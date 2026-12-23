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

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    const v = paraNumero(valor);
    if (!pedidoId) return setErro("Selecione o pedido.");
    if (!(v > 0)) return setErro("Informe um valor válido.");
    const saldo = saldoPedido(d, pedidoId);
    if (v > saldo + 0.001) return setErro(`Valor maior que o saldo do pedido (${brl(saldo)}).`);
    registrarPagamento({
      pedidoId,
      valor: v,
      forma,
      parcelas: forma === "cartao_credito" ? parcelas : 1,
      data: dataPg,
      observacao: obs,
    });
    setErro("");
    setObs("");
    if (!fixo) escolherPedido("");
    aoConcluir?.();
  }

  return (
    <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
      {!fixo && <SeletorPedido d={d} valor={pedidoId} onChange={escolherPedido} />}
      <Campo rotulo="Valor (R$)">
        <Input value={valor} inputMode="decimal" onChange={(e) => setValor(e.target.value)} required />
      </Campo>
      <Campo rotulo="Forma">
        <Select value={forma} onChange={(e) => setForma(e.target.value as NovoPagamento["forma"])}>
          {(["pix", "dinheiro", "cartao_credito", "cartao_debito"] as const).map((f) => (
            <option key={f} value={f}>
              {nomeForma[f]}
            </option>
          ))}
        </Select>
      </Campo>
      {forma === "cartao_credito" && (
        <Campo rotulo="Parcelas no cartão">
          <Select value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}x
              </option>
            ))}
          </Select>
        </Campo>
      )}
      <Campo rotulo="Data">
        <Input type="date" value={dataPg} onChange={(e) => setDataPg(e.target.value)} />
      </Campo>
      <Campo rotulo="Observação" className="sm:col-span-2">
        <Input value={obs} placeholder="Ex.: entrada, NSU, comprovante…" onChange={(e) => setObs(e.target.value)} />
      </Campo>
      {erro && <p className="text-sm text-red-600 sm:col-span-2">{erro}</p>}
      <div className="sm:col-span-2">
        <Botao type="submit" variante="sucesso">
          Registrar pagamento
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

  function escolherPedido(id: string) {
    setPedidoId(id);
    const s = id ? saldoSemCobranca(d, id) : 0;
    setValor(s ? valorEmTexto(s) : "");
  }

  const v = paraNumero(valor);
  const valorParcela = v > 0 ? v / parcelas : 0;

  function gerar(e: React.FormEvent) {
    e.preventDefault();
    if (!pedidoId) return setErro("Selecione o pedido.");
    if (!(v > 0)) return setErro("Informe um valor válido.");
    const livre = saldoSemCobranca(d, pedidoId);
    if (v > livre + 0.001)
      return setErro(`Valor maior que o saldo sem cobrança (${brl(livre)}). Cancele boletos em aberto antes.`);
    if (vencimento < hojeISO()) return setErro("O vencimento não pode estar no passado.");
    const ids = gerarBoletos({ pedidoId, valorTotal: v, parcelas, primeiroVencimento: vencimento });
    router.push(ids.length === 1 ? `/boletos/${ids[0]}` : `/boletos/carne?pedido=${pedidoId}`);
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
        <Botao type="submit">Gerar boleto{parcelas > 1 ? "s" : ""}</Botao>
      </div>
    </form>
  );
}
