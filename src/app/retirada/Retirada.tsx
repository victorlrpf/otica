"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormPagamento } from "@/components/Formularios";
import { Botao, Campo, Cartao, Carregando, Input, Selo, Titulo, Vazio } from "@/components/ui";
import { brl, data, hojeISO } from "@/lib/format";
import { pedidoCombina } from "@/lib/pedidos";
import { registrarRetirada, saldoPedido, saldoSemCobranca, useDados } from "@/lib/store";

export function Retirada() {
  const d = useDados();
  const params = useSearchParams();
  const router = useRouter();
  const [selecionado, setSelecionado] = useState<string | null>(params.get("pedido"));
  const [busca, setBusca] = useState("");
  if (!d) return <Carregando />;

  const prontos = d.pedidos.filter((p) => p.status === "pronto");
  const lista = prontos.filter((p) => pedidoCombina(p, busca));
  const pedido = prontos.find((p) => p.id === selecionado);

  return (
    <>
      <Titulo sub="Entrega dos óculos prontos ao cliente">Retirada de óculos</Titulo>
      <div className="grid gap-6 lg:grid-cols-5">
        <Cartao titulo={`Prontos (${prontos.length})`} className="lg:col-span-2">
          <Input
            placeholder="Buscar por nome, CPF ou nº"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="mb-3"
          />
          {lista.length === 0 ? (
            <Vazio>Nenhum óculos aguardando retirada.</Vazio>
          ) : (
            <ul className="grid gap-2">
              {lista.map((p) => {
                const saldo = saldoPedido(d, p.id);
                return (
                  <li key={p.id}>
                    <button
                      onClick={() => setSelecionado(p.id)}
                      className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${
                        selecionado === p.id
                          ? "border-indigo-500 bg-indigo-50"
                          : "border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          #{p.numero} · {p.cliente.nome}
                        </span>
                        {saldo > 0 ? (
                          <Selo cor="bg-amber-100 text-amber-800">{brl(saldo)}</Selo>
                        ) : (
                          <Selo cor="bg-emerald-100 text-emerald-800">Quitado</Selo>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">
                        {p.armacao} · pronto em {data(p.dataPronto)}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>

        <div className="lg:col-span-3">
          {pedido ? (
            <FormRetirada
              key={pedido.id}
              d={d}
              pedidoId={pedido.id}
              aoEntregar={() => router.push(`/pedidos/${pedido.id}`)}
            />
          ) : (
            <Cartao>
              <Vazio>Selecione um pedido na lista para registrar a retirada.</Vazio>
            </Cartao>
          )}
        </div>
      </div>
    </>
  );
}

function FormRetirada({
  d,
  pedidoId,
  aoEntregar,
}: {
  d: NonNullable<ReturnType<typeof useDados>>;
  pedidoId: string;
  aoEntregar: () => void;
}) {
  const p = d.pedidos.find((x) => x.id === pedidoId)!;
  const saldo = saldoPedido(d, p.id);
  const [retiradoPor, setRetiradoPor] = useState(p.cliente.nome);
  const [dataRet, setDataRet] = useState(hojeISO());
  const [conferido, setConferido] = useState(false);

  const [enviando, setEnviando] = useState(false);

  async function entregar() {
    if (!retiradoPor.trim()) return alert("Informe quem está retirando.");
    if (
      saldo > 0 &&
      !confirm(`Ainda há saldo de ${brl(saldo)} em aberto. Entregar mesmo assim?`)
    )
      return;
    setEnviando(true);
    try {
      await registrarRetirada(p.id, retiradoPor.trim(), dataRet);
    } catch {
      // erro já exibido: continua na tela para tentar de novo
      setEnviando(false);
      return;
    }
    aoEntregar();
  }

  return (
    <div className="grid gap-6">
      <Cartao titulo={`Pedido #${p.numero}`}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link href={`/pedidos/${p.id}`} className="text-lg font-semibold hover:underline">
              {p.cliente.nome}
            </Link>
            <p className="text-sm text-zinc-500">
              {p.cliente.cpf} · {p.cliente.telefone}
            </p>
          </div>
          <div className="text-right text-sm">
            <div>Total {brl(p.valorTotal)}</div>
            <div className={saldo > 0 ? "font-semibold text-amber-700" : "font-semibold text-emerald-700"}>
              {saldo > 0 ? `Saldo ${brl(saldo)}` : "Quitado"}
            </div>
          </div>
        </div>
        <p className="mb-4 rounded-lg bg-zinc-50 p-3 text-sm">
          <strong>{p.armacao}</strong>
          <br />
          {p.lentes}
          <br />
          <span className="font-mono text-xs text-zinc-600">
            OD {p.receita.od.esferico || "—"} {p.receita.od.cilindrico} {p.receita.od.eixo && `× ${p.receita.od.eixo}°`} · OE{" "}
            {p.receita.oe.esferico || "—"} {p.receita.oe.cilindrico} {p.receita.oe.eixo && `× ${p.receita.oe.eixo}°`}
            {p.receita.adicao && ` · Ad ${p.receita.adicao}`}
          </span>
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Retirado por">
            <Input value={retiradoPor} onChange={(e) => setRetiradoPor(e.target.value)} />
          </Campo>
          <Campo rotulo="Data da retirada">
            <Input type="date" value={dataRet} onChange={(e) => setDataRet(e.target.value)} />
          </Campo>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={conferido} onChange={(e) => setConferido(e.target.checked)} />
          Conferi armação, lentes e ajuste com o cliente
        </label>
        <div className="mt-4">
          <Botao variante="sucesso" disabled={!conferido || enviando} onClick={entregar}>
            {enviando ? "Registrando…" : "Confirmar entrega"}
          </Botao>
        </div>
      </Cartao>

      {saldo > 0 && (
        <Cartao titulo="Receber saldo antes da entrega">
          {saldoSemCobranca(d, p.id) < saldo && (
            <p className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">
              {brl(saldo - saldoSemCobranca(d, p.id))} do saldo está em boleto(s) em aberto.{" "}
              <Link href={`/pedidos/${p.id}`} className="underline">
                Ver boletos do pedido
              </Link>
            </p>
          )}
          <FormPagamento key={saldo} d={d} pedidoId={p.id} />
        </Cartao>
      )}
    </div>
  );
}
