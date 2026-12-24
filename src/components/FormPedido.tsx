"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao, Campo, Cartao, Input, classeInput } from "@/components/ui";
import { brl, hojeISO, mascaraCPF, mascaraTelefone, paraNumero, somarDias, valorEmTexto } from "@/lib/format";
import { avisoTotalMinimo, receitaVazia, valorDoDesconto, type NovoPedido } from "@/lib/store";
import {
  filtrarAdicao,
  filtrarDioptria,
  filtrarDnp,
  filtrarEixo,
  formatarDioptria,
  validarReceita,
} from "@/lib/receita";
import type { Grau, Pedido, Receita } from "@/lib/types";

const emTexto = (v?: number) => (v ? valorEmTexto(v) : "");

/** Formulário do pedido, usado para criar (sem "inicial") e para editar. */
export function FormPedido({
  inicial,
  totalMinimo = 0,
  aoSalvar,
}: {
  inicial?: Pedido;
  /** Já pago ou em boletos em aberto: o total não pode ficar abaixo disso */
  totalMinimo?: number;
  aoSalvar: (input: NovoPedido) => Promise<void>;
}) {
  const router = useRouter();
  const [cliente, setCliente] = useState({ nome: "", cpf: "", telefone: "", endereco: "", ...inicial?.cliente });
  const [armacao, setArmacao] = useState(inicial?.armacao ?? "");
  const [lentes, setLentes] = useState(inicial?.lentes ?? "");
  const [receita, setReceita] = useState<Receita>(inicial?.receita ?? receitaVazia());
  const [valorArmacao, setValorArmacao] = useState(emTexto(inicial?.valorArmacao));
  const [valorLentes, setValorLentes] = useState(emTexto(inicial?.valorLentes));
  const [desconto, setDesconto] = useState(
    inicial?.descontoPercentual ? String(inicial.descontoPercentual).replace(".", ",") : "",
  );
  const [dataPedido, setDataPedido] = useState(inicial?.dataPedido ?? hojeISO());
  const [previsao, setPrevisao] = useState(inicial?.previsaoEntrega ?? somarDias(hojeISO(), 7));
  const [obs, setObs] = useState(inicial?.observacoes ?? "");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const num = (s: string) => (s.trim() ? paraNumero(s) : 0);
  const vArm = num(valorArmacao);
  const vLen = num(valorLentes);
  const pDesc = num(desconto);
  const subtotal = vArm + vLen;
  const vDesc = Number.isNaN(subtotal + pDesc) ? 0 : valorDoDesconto(subtotal, pDesc);
  const total = subtotal - vDesc;

  function grau(olho: "od" | "oe", campo: keyof Grau, v: string) {
    const filtrado = campo === "eixo" ? filtrarEixo(v) : filtrarDioptria(v);
    setReceita((r) => ({ ...r, [olho]: { ...r[olho], [campo]: filtrado } }));
  }

  function formatarGrau(olho: "od" | "oe", campo: keyof Grau) {
    if (campo === "eixo") return;
    setReceita((r) => ({ ...r, [olho]: { ...r[olho], [campo]: formatarDioptria(r[olho][campo]) } }));
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!cliente.nome.trim()) return setErro("Informe o nome do cliente.");
    const erroReceita = validarReceita(receita);
    if (erroReceita) return setErro(erroReceita);
    if (!armacao.trim() && !lentes.trim()) return setErro("Informe a armação ou as lentes.");
    if ([vArm, vLen, pDesc].some((v) => Number.isNaN(v) || v < 0)) return setErro("Confira os valores informados.");
    if (pDesc > 100) return setErro("O desconto não pode passar de 100%.");
    if (!(total > 0)) return setErro("Informe o valor da armação e/ou das lentes.");
    if (Math.round(total * 100) < Math.round(totalMinimo * 100)) return setErro(avisoTotalMinimo(totalMinimo));
    setErro("");
    setSalvando(true);
    try {
      await aoSalvar({
        cliente,
        armacao,
        valorArmacao: vArm,
        lentes,
        valorLentes: vLen,
        descontoPercentual: pDesc,
        receita,
        dataPedido,
        previsaoEntrega: previsao,
        observacoes: obs,
      });
    } catch {
      // erro já exibido; o formulário continua aberto para tentar de novo
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar}>
      <div className="grid gap-6">
        <Cartao titulo="Cliente">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Nome *">
              <Input value={cliente.nome} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} required />
            </Campo>
            <Campo rotulo="CPF">
              <Input value={cliente.cpf} inputMode="numeric" onChange={(e) => setCliente({ ...cliente, cpf: mascaraCPF(e.target.value) })} />
            </Campo>
            <Campo rotulo="Telefone">
              <Input value={cliente.telefone} inputMode="tel" onChange={(e) => setCliente({ ...cliente, telefone: mascaraTelefone(e.target.value) })} />
            </Campo>
            <Campo rotulo="Endereço">
              <Input value={cliente.endereco} onChange={(e) => setCliente({ ...cliente, endereco: e.target.value })} />
            </Campo>
          </div>
        </Cartao>

        <Cartao titulo="Receita">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px] text-sm">
              <thead>
                <tr className="text-left text-zinc-500">
                  <th className="w-10 pb-2 font-medium" />
                  <th className="pb-2 font-medium">Esférico</th>
                  <th className="pb-2 font-medium">Cilíndrico</th>
                  <th className="pb-2 font-medium">Eixo</th>
                </tr>
              </thead>
              <tbody>
                {(["od", "oe"] as const).map((olho) => (
                  <tr key={olho}>
                    <td className="py-1 font-semibold uppercase">{olho}</td>
                    {(["esferico", "cilindrico", "eixo"] as const).map((c) => (
                      <td key={c} className="py-1 pr-2">
                        <input
                          className={classeInput}
                          value={receita[olho][c]}
                          placeholder={c === "eixo" ? "0–180" : "±0,00"}
                          inputMode={c === "eixo" ? "numeric" : undefined}
                          aria-label={`${{ esferico: "Esférico", cilindrico: "Cilíndrico", eixo: "Eixo" }[c]} ${olho.toUpperCase()}`}
                          onChange={(e) => grau(olho, c, e.target.value)}
                          onBlur={() => formatarGrau(olho, c)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Campo rotulo="Adição">
              <Input
                value={receita.adicao}
                placeholder="+0,00"
                inputMode="decimal"
                onChange={(e) => setReceita({ ...receita, adicao: filtrarAdicao(e.target.value) })}
                onBlur={() => setReceita((r) => ({ ...r, adicao: formatarDioptria(r.adicao) }))}
              />
            </Campo>
            <Campo rotulo="DNP (OD/OE)">
              <Input
                value={receita.dnp}
                placeholder="31/32"
                inputMode="decimal"
                onChange={(e) => setReceita({ ...receita, dnp: filtrarDnp(e.target.value) })}
              />
            </Campo>
            <Campo rotulo="Médico">
              <Input value={receita.medico} onChange={(e) => setReceita({ ...receita, medico: e.target.value })} />
            </Campo>
          </div>
        </Cartao>

        <Cartao titulo="Óculos e valores">
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Campo rotulo="Armação">
              <Input value={armacao} placeholder="Marca / modelo / cor" onChange={(e) => setArmacao(e.target.value)} />
            </Campo>
            <Campo rotulo="Valor da armação (R$)">
              <Input value={valorArmacao} inputMode="decimal" placeholder="0,00" onChange={(e) => setValorArmacao(e.target.value)} />
            </Campo>
            <Campo rotulo="Lentes">
              <Input value={lentes} placeholder="Tipo, índice, tratamentos" onChange={(e) => setLentes(e.target.value)} />
            </Campo>
            <Campo rotulo="Valor das lentes (R$)">
              <Input value={valorLentes} inputMode="decimal" placeholder="0,00" onChange={(e) => setValorLentes(e.target.value)} />
            </Campo>
            <div className="hidden sm:block" />
            <Campo rotulo="Desconto (%)">
              <div className="relative">
                <Input
                  value={desconto}
                  inputMode="decimal"
                  placeholder="0"
                  className="pr-8"
                  onChange={(e) => setDesconto(e.target.value)}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-zinc-500">
                  %
                </span>
              </div>
            </Campo>
          </div>

          <dl className="mt-5 grid gap-1 rounded-lg bg-zinc-50 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-600">Armação</dt>
              <dd>{brl(vArm || 0)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-600">Lentes</dt>
              <dd>{brl(vLen || 0)}</dd>
            </div>
            {vDesc > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Desconto ({pct(pDesc)})</dt>
                <dd>− {brl(vDesc)}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-zinc-200 pt-2 text-base font-semibold">
              <dt>Valor do produto</dt>
              <dd>{brl(Number.isNaN(total) ? 0 : Math.max(0, total))}</dd>
            </div>
          </dl>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-4">
              <Campo rotulo="Data do pedido">
                <Input type="date" value={dataPedido} required onChange={(e) => setDataPedido(e.target.value)} />
              </Campo>
              <Campo rotulo="Previsão de entrega">
                <Input type="date" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
              </Campo>
            </div>
            <Campo rotulo="Observações" className="sm:col-span-2">
              <textarea className={classeInput} rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
            </Campo>
          </div>
        </Cartao>

        {erro && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{erro}</p>}

        <div className="flex justify-end gap-2">
          <Botao variante="secundario" onClick={() => router.back()}>
            Cancelar
          </Botao>
          <Botao type="submit" disabled={salvando}>
            {salvando ? "Salvando…" : inicial ? "Salvar alterações" : "Salvar pedido"}
          </Botao>
        </div>
      </div>
    </form>
  );
}

function pct(v: number) {
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}
