"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao, Campo, Input, Select } from "@/components/ui";
import { brl, hojeISO, nomeForma, paraNumero, somarDias, valorEmTexto } from "@/lib/format";
import {
  gerarBoletos,
  registrarPagamento,
  saldoPedido,
  saldoSemCobranca,
  type NovoPagamento,
} from "@/lib/store";
import type { Dados } from "@/lib/types";

function SeletorPedido({
  d,
  valor,
  onChange,
}: {
  d: Dados;
  valor: string;
  onChange: (id: string) => void;
}) {
  const abertos = d.pedidos.filter(
    (p) => p.status !== "cancelado" && saldoPedido(d, p.id) > 0,
  );
  return (
    <Campo rotulo="Pedido" className="sm:col-span-2">
      <Select value={valor} onChange={(e) => onChange(e.target.value)} required>
        <option value="">Selecione um pedido com saldo…</option>
        {abertos.map((p) => (
          <option key={p.id} value={p.id}>
            #{p.numero} · {p.cliente.nome} · saldo {brl(saldoPedido(d, p.id))}
          </option>
        ))}
      </Select>
    </Campo>
  );
}

const dicaObs: Record<NovoPagamento["forma"], string> = {
  pix: "ID da transação / quem enviou (opcional)",
  dinheiro: "Ex.: entrada, troco (opcional)",
  credito: "Bandeira / NSU do comprovante (opcional)",
  debito: "Bandeira / NSU do comprovante (opcional)",
  boleto: "Banco / autenticação do boleto pago (opcional)",
};

export function FormPagamento({
  d,
  pedidoId: fixo,
  aoConcluir,
}: {
  d: Dados;
  pedidoId?: string;
  aoConcluir?: () => void;
}) {
  const [pedidoId, setPedidoId] = useState(fixo ?? "");
  const saldoInicial = pedidoId ? saldoSemCobranca(d, pedidoId) : 0;
  const [valor, setValor] = useState(saldoInicial ? valorEmTexto(saldoInicial) : "");
  const [forma, setForma] = useState<NovoPagamento["forma"]>("pix");
  const [parcelas, setParcelas] = useState(1);
  const [dataPg, setDataPg] = useState(hojeISO());
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");

  function escolherPedido(id: string) {
    setPedidoId(id);
    const s = id ? saldoSemCobranca(d, id) : 0;
    setValor(s ? valorEmTexto(s) : "");
  }

  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const v = paraNumero(valor);
    if (!pedidoId) return setErro("Selecione o pedido.");
    if (!(v > 0)) return setErro("Informe um valor válido.");
    const saldo = saldoPedido(d, pedidoId);
    if (v > saldo + 0.001) return setErro(`Valor maior que o saldo do pedido (${brl(saldo)}).`);
    setEnviando(true);
    try {
      await registrarPagamento({ pedidoId, valor: v, forma, parcelas, data: dataPg, observacao: obs });
      setErro("");
      setObs("");
      setParcelas(1);
      if (!fixo) escolherPedido("");
      aoConcluir?.();
    } catch {
      // erro já exibido
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
      {!fixo && <SeletorPedido d={d} valor={pedidoId} onChange={escolherPedido} />}
      <Campo rotulo="Valor (R$)">
        <Input value={valor} inputMode="decimal" onChange={(e) => setValor(e.target.value)} required />
      </Campo>
      <div className="flex flex-col gap-1 text-sm sm:col-span-2">
        <span className="font-medium text-zinc-700">Cliente pagou via</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup">
          {(["pix", "dinheiro", "credito", "debito", "boleto"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={forma === f}
              onClick={() => setForma(f)}
              className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                forma === f
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {nomeForma[f]}
            </button>
          ))}
        </div>
      </div>
      <Campo rotulo="Data">
        <Input type="date" value={dataPg} onChange={(e) => setDataPg(e.target.value)} />
      </Campo>
      {forma === "credito" && (
        <Campo rotulo="Parcelas no cartão">
          <Select value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "À vista" : `${n}x`}
              </option>
            ))}
          </Select>
        </Campo>
      )}
      <Campo rotulo="Observação" className="sm:col-span-2">
        <Input value={obs} placeholder={dicaObs[forma]} onChange={(e) => setObs(e.target.value)} />
      </Campo>
      {erro && <p className="text-sm text-red-600 sm:col-span-2">{erro}</p>}
      <div className="sm:col-span-2">
        <Botao type="submit" variante="sucesso" disabled={enviando}>
          {enviando ? "Registrando…" : `Registrar pagamento via ${nomeForma[forma]}`}
        </Botao>
      </div>
    </form>
  );
}

export function FormBoleto({
  d,
  pedidoId: fixo,
}: {
  d: Dados;
  pedidoId?: string;
}) {
  const router = useRouter();
  const [pedidoId, setPedidoId] = useState(fixo ?? "");
  const saldoInicial = pedidoId ? saldoSemCobranca(d, pedidoId) : 0;
  const [valor, setValor] = useState(saldoInicial ? valorEmTexto(saldoInicial) : "");
  const [parcelas, setParcelas] = useState(1);
  const [vencimento, setVencimento] = useState(somarDias(hojeISO(), 7));
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  function escolherPedido(id: string) {
    setPedidoId(id);
    const s = id ? saldoSemCobranca(d, id) : 0;
    setValor(s ? valorEmTexto(s) : "");
  }

  const v = paraNumero(valor);
  const valorParcela = v > 0 ? v / parcelas : 0;

  async function gerar(e: React.FormEvent) {
    e.preventDefault();
    if (!pedidoId) return setErro("Selecione o pedido.");
    if (!(v > 0)) return setErro("Informe um valor válido.");
    const livre = saldoSemCobranca(d, pedidoId);
    if (v > livre + 0.001)
      return setErro(`Valor maior que o saldo sem cobrança (${brl(livre)}). Cancele boletos em aberto antes.`);
    if (vencimento < hojeISO()) return setErro("O vencimento não pode estar no passado.");
    setEnviando(true);
    try {
      const ids = await gerarBoletos({ pedidoId, valorTotal: v, parcelas, primeiroVencimento: vencimento }, d);
      router.push(ids.length === 1 ? `/boletos/${ids[0]}` : `/boletos/carne?pedido=${pedidoId}`);
    } catch {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={gerar} className="grid gap-4 sm:grid-cols-2">
      {!fixo && <SeletorPedido d={d} valor={pedidoId} onChange={escolherPedido} />}
      <Campo rotulo="Valor total (R$)">
        <Input value={valor} inputMode="decimal" onChange={(e) => setValor(e.target.value)} required />
      </Campo>
      <Campo rotulo="Parcelas (carnê)">
        <Select value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "À vista (1 boleto)" : `${n} boletos mensais`}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo rotulo={parcelas > 1 ? "1º vencimento" : "Vencimento"}>
        <Input type="date" value={vencimento} min={hojeISO()} onChange={(e) => setVencimento(e.target.value)} />
      </Campo>
      <div className="flex items-end text-sm text-zinc-600">
        {parcelas > 1 && valorParcela > 0 && <span>{parcelas}x de ≈ {brl(valorParcela)}</span>}
      </div>
      {erro && <p className="text-sm text-red-600 sm:col-span-2">{erro}</p>}
      <div className="sm:col-span-2">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Gerando…" : `Gerar boleto${parcelas > 1 ? "s" : ""}`}
        </Botao>
      </div>
    </form>
  );
}
