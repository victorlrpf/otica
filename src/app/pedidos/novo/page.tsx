"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao, Campo, Cartao, Input, Titulo, classeInput } from "@/components/ui";
import { hojeISO, mascaraCPF, mascaraTelefone, paraNumero, somarDias } from "@/lib/format";
import { criarPedido, receitaVazia } from "@/lib/store";
import type { Grau, Receita } from "@/lib/types";

export default function NovoPedido() {
  const router = useRouter();
  const [cliente, setCliente] = useState({ nome: "", cpf: "", telefone: "", endereco: "" });
  const [armacao, setArmacao] = useState("");
  const [lentes, setLentes] = useState("");
  const [receita, setReceita] = useState<Receita>(receitaVazia());
  const [valor, setValor] = useState("");
  const [dataPedido, setDataPedido] = useState(hojeISO());
  const [previsao, setPrevisao] = useState(somarDias(hojeISO(), 7));
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");

  function grau(olho: "od" | "oe", campo: keyof Grau, v: string) {
    setReceita((r) => ({ ...r, [olho]: { ...r[olho], [campo]: v } }));
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    const valorTotal = paraNumero(valor);
    if (!cliente.nome.trim()) return setErro("Informe o nome do cliente.");
    if (!armacao.trim() && !lentes.trim()) return setErro("Informe a armação ou as lentes.");
    if (!(valorTotal > 0)) return setErro("Informe um valor total válido.");
    const id = criarPedido({
      cliente,
      armacao,
      lentes,
      receita,
      valorTotal,
      dataPedido,
      previsaoEntrega: previsao,
      observacoes: obs,
    });
    router.push(`/pedidos/${id}`);
  }

  return (
    <form onSubmit={salvar}>
      <Titulo sub="Cadastre o cliente, a receita e o valor">Novo pedido de óculos</Titulo>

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
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-zinc-500">
                  <th className="w-16 pb-2 font-medium" />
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
                          onChange={(e) => grau(olho, c, e.target.value)}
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
              <Input value={receita.adicao} placeholder="+0,00" onChange={(e) => setReceita({ ...receita, adicao: e.target.value })} />
            </Campo>
            <Campo rotulo="DNP (OD/OE)">
              <Input value={receita.dnp} placeholder="31/32" onChange={(e) => setReceita({ ...receita, dnp: e.target.value })} />
            </Campo>
            <Campo rotulo="Médico">
              <Input value={receita.medico} onChange={(e) => setReceita({ ...receita, medico: e.target.value })} />
            </Campo>
          </div>
        </Cartao>

        <Cartao titulo="Óculos e valores">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Armação">
              <Input value={armacao} placeholder="Marca / modelo / cor" onChange={(e) => setArmacao(e.target.value)} />
            </Campo>
            <Campo rotulo="Lentes">
              <Input value={lentes} placeholder="Tipo, índice, tratamentos" onChange={(e) => setLentes(e.target.value)} />
            </Campo>
            <Campo rotulo="Valor total (R$) *">
              <Input value={valor} inputMode="decimal" placeholder="0,00" onChange={(e) => setValor(e.target.value)} required />
            </Campo>
            <div className="grid grid-cols-2 gap-4">
              <Campo rotulo="Data do pedido">
                <Input type="date" value={dataPedido} onChange={(e) => setDataPedido(e.target.value)} />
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
          <Botao type="submit">Salvar pedido</Botao>
        </div>
      </div>
    </form>
  );
}
