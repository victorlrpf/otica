"use client";

import Link from "next/link";
import { useState } from "react";
import { FormPagamento } from "@/components/Formularios";
import { Botao, Cartao, Carregando, Selo, Tabela, Titulo, Vazio } from "@/components/ui";
import {
  brl,
  corStatusPagamento,
  data,
  hojeISO,
  nomeForma,
  nomeStatusPagamento,
} from "@/lib/format";
import { cancelarPagamento, useDados } from "@/lib/store";
import type { FormaPagamento } from "@/lib/types";

export default function Pagamentos() {
  const d = useDados();
  const [mes, setMes] = useState(hojeISO().slice(0, 7));
  const [novo, setNovo] = useState(false);
  if (!d) return <Carregando />;

  const doMes = d.pagamentos
    .filter((p) => p.data.startsWith(mes))
    .sort((a, b) => b.data.localeCompare(a.data));
  const pagos = doMes.filter((p) => p.status === "pago");
  const totalMes = pagos.reduce((s, p) => s + p.valor, 0);
  const pendente = doMes
    .filter((p) => p.status === "pendente")
    .reduce((s, p) => s + p.valor, 0);
  const porForma = pagos.reduce<Partial<Record<FormaPagamento, number>>>((acc, p) => {
    acc[p.forma] = (acc[p.forma] ?? 0) + p.valor;
    return acc;
  }, {});

  const pedidoDe = (id: string) => d.pedidos.find((p) => p.id === id);

  return (
    <>
      <Titulo
        sub="Recebimentos por pedido"
        acoes={<Botao onClick={() => setNovo(!novo)}>{novo ? "Fechar" : "+ Registrar pagamento"}</Botao>}
      >
        Pagamentos
      </Titulo>

      {novo && (
        <Cartao titulo="Novo pagamento" className="mb-6">
          <FormPagamento d={d} aoConcluir={() => setNovo(false)} />
        </Cartao>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Cartao>
          <label className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Mês
            <input
              type="month"
              value={mes}
              onChange={(e) => setMes(e.target.value)}
              className="mt-2 block w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-base font-normal normal-case tracking-normal text-zinc-900"
            />
          </label>
        </Cartao>
        <Cartao>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Recebido</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">{brl(totalMes)}</p>
          <p className="mt-1 text-xs text-zinc-500">
            {Object.entries(porForma)
              .map(([f, v]) => `${nomeForma[f as FormaPagamento]} ${brl(v)}`)
              .join(" · ") || "—"}
          </p>
        </Cartao>
        <Cartao>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Boletos a vencer no mês</p>
          <p className="mt-2 text-2xl font-semibold text-amber-700">{brl(pendente)}</p>
        </Cartao>
      </div>

      {doMes.length === 0 ? (
        <Vazio>Nenhum pagamento neste mês.</Vazio>
      ) : (
        <Tabela>
          <thead>
            <tr>
              <th>Data</th>
              <th>Pedido</th>
              <th>Forma</th>
              <th className="text-right">Valor</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {doMes.map((pg) => {
              const pedido = pedidoDe(pg.pedidoId);
              return (
                <tr key={pg.id}>
                  <td>{data(pg.data)}</td>
                  <td>
                    {pedido ? (
                      <Link href={`/pedidos/${pedido.id}`} className="font-medium hover:underline">
                        #{pedido.numero} · {pedido.cliente.nome}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {pg.observacao && <div className="text-xs text-zinc-500">{pg.observacao}</div>}
                  </td>
                  <td>
                    {nomeForma[pg.forma]}
                    {pg.parcelas > 1 && ` ${pg.parcelas}x`}
                  </td>
                  <td className="text-right">{brl(pg.valor)}</td>
                  <td>
                    <Selo cor={corStatusPagamento[pg.status]}>{nomeStatusPagamento[pg.status]}</Selo>
                  </td>
                  <td className="text-right">
                    {pg.boletoId ? (
                      <Link href={`/boletos/${pg.boletoId}`} className="text-xs text-indigo-600 hover:underline">
                        Ver boleto
                      </Link>
                    ) : (
                      pg.status === "pago" && (
                        <Botao
                          pequeno
                          variante="perigo"
                          onClick={() => confirm("Estornar este pagamento?") && cancelarPagamento(pg.id)}
                        >
                          Estornar
                        </Botao>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Tabela>
      )}
    </>
  );
}
