"use client";

import Link from "next/link";
import { useState } from "react";
import { Botao, Carregando, Input, Selo, Tabela, Titulo, Vazio, classeBotao } from "@/components/ui";
import { brl, corStatusPedido, data, hojeISO, nomeStatusPedido } from "@/lib/format";
import { marcarPronto, saldoPedido, useDados } from "@/lib/store";
import type { StatusPedido } from "@/lib/types";

const filtros: (StatusPedido | "todos")[] = ["todos", "producao", "pronto", "entregue", "cancelado"];

export default function Pedidos() {
  const d = useDados();
  const [filtro, setFiltro] = useState<StatusPedido | "todos">("todos");
  const [busca, setBusca] = useState("");
  if (!d) return <Carregando />;

  const termo = busca.trim().toLowerCase();
  const lista = d.pedidos.filter(
    (p) =>
      (filtro === "todos" || p.status === filtro) &&
      (!termo ||
        p.cliente.nome.toLowerCase().includes(termo) ||
        p.cliente.cpf.includes(termo) ||
        String(p.numero) === termo),
  );
  const hoje = hojeISO();

  return (
    <>
      <Titulo
        sub="Pedidos de óculos: produção, pronto e entrega"
        acoes={
          <Link href="/pedidos/novo" className={classeBotao()}>
            + Novo pedido
          </Link>
        }
      >
        Óculos
      </Titulo>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {filtros.map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              filtro === f ? "bg-indigo-600 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {f === "todos" ? "Todos" : nomeStatusPedido[f]}
          </button>
        ))}
        <Input
          placeholder="Buscar por nome, CPF ou nº"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="w-full sm:ml-auto sm:w-72"
        />
      </div>

      {lista.length === 0 ? (
        <Vazio>Nenhum pedido encontrado.</Vazio>
      ) : (
        <Tabela>
          <thead>
            <tr>
              <th className="hidden sm:table-cell">Nº</th>
              <th>Cliente</th>
              <th className="hidden md:table-cell">Óculos</th>
              <th className="hidden sm:table-cell">Previsão</th>
              <th className="hidden text-right lg:table-cell">Total</th>
              <th className="text-right">Saldo</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => {
              const saldo = saldoPedido(d, p.id);
              const atrasado = p.status === "producao" && p.previsaoEntrega < hoje;
              return (
                <tr key={p.id} className="hover:bg-zinc-50">
                  <td className="hidden font-mono text-zinc-500 sm:table-cell">#{p.numero}</td>
                  <td>
                    <Link href={`/pedidos/${p.id}`} className="font-medium hover:underline">
                      {p.cliente.nome}
                    </Link>
                    <div className="text-xs text-zinc-500">
                      <span className="sm:hidden">#{p.numero} · </span>
                      {p.cliente.telefone}
                    </div>
                  </td>
                  <td className="hidden max-w-56 md:table-cell">
                    <div className="truncate">{p.armacao}</div>
                    <div className="truncate text-xs text-zinc-500">{p.lentes}</div>
                  </td>
                  <td className={`hidden sm:table-cell ${atrasado ? "font-medium text-red-600" : ""}`}>
                    {data(p.previsaoEntrega)}
                  </td>
                  <td className="hidden text-right lg:table-cell">{brl(p.valorTotal)}</td>
                  <td className={`text-right ${saldo > 0 ? "font-medium text-amber-700" : "text-zinc-400"}`}>
                    {brl(saldo)}
                  </td>
                  <td>
                    <Selo cor={corStatusPedido[p.status]}>{nomeStatusPedido[p.status]}</Selo>
                  </td>
                  <td className="text-right">
                    {p.status === "producao" && (
                      <Botao pequeno variante="secundario" onClick={() => marcarPronto(p.id)}>
                        Marcar pronto
                      </Botao>
                    )}
                    {p.status === "pronto" && (
                      <Link href={`/retirada?pedido=${p.id}`} className={classeBotao("sucesso", true)}>
                        Entregar
                      </Link>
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
