"use client";

import Link from "next/link";
import { useState } from "react";
import { FormBoleto } from "@/components/Formularios";
import { Botao, Cartao, Carregando, Input, Selo, Tabela, Titulo, Vazio } from "@/components/ui";
import { brl, corStatusBoleto, data, hojeISO, nomeStatusBoleto } from "@/lib/format";
import { baixarBoleto, cancelarBoleto, statusBoleto, useDados } from "@/lib/store";
import type { StatusBoleto } from "@/lib/types";

type Filtro = StatusBoleto | "vencido" | "todos";
const filtros: Filtro[] = ["todos", "aberto", "vencido", "pago", "cancelado"];

export default function Boletos() {
  const d = useDados();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);
  if (!d) return <Carregando />;

  const termo = busca.trim().toLowerCase();
  const lista = [...d.boletos]
    .filter((b) => filtro === "todos" || statusBoleto(b) === filtro)
    .filter(
      (b) =>
        !termo ||
        b.sacado.nome.toLowerCase().includes(termo) ||
        b.nossoNumero.includes(termo) ||
        b.linhaDigitavel.replace(/\D/g, "").includes(termo.replace(/\D/g, "") || "§"),
    )
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  const emAberto = d.boletos.filter((b) => b.status === "aberto");
  const totalAberto = emAberto.reduce((s, b) => s + b.valor, 0);
  const totalVencido = emAberto
    .filter((b) => statusBoleto(b) === "vencido")
    .reduce((s, b) => s + b.valor, 0);

  return (
    <>
      <Titulo
        sub={`Em aberto: ${brl(totalAberto)} · Vencido: ${brl(totalVencido)}`}
        acoes={<Botao onClick={() => setNovo(!novo)}>{novo ? "Fechar" : "+ Gerar boleto"}</Botao>}
      >
        Boletos
      </Titulo>

      {novo && (
        <Cartao titulo="Gerar boleto / carnê" className="mb-6">
          <FormBoleto d={d} />
        </Cartao>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {filtros.map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              filtro === f ? "bg-indigo-600 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {f === "todos" ? "Todos" : nomeStatusBoleto[f]}
          </button>
        ))}
        <Input
          placeholder="Nome, nosso número ou linha digitável"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="ml-auto max-w-xs"
        />
      </div>

      {lista.length === 0 ? (
        <Vazio>Nenhum boleto. Gere um a partir de um pedido com saldo.</Vazio>
      ) : (
        <Tabela>
          <thead>
            <tr>
              <th>Pagador</th>
              <th>Nosso nº</th>
              <th>Parcela</th>
              <th>Vencimento</th>
              <th className="text-right">Valor</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((b) => {
              const st = statusBoleto(b);
              return (
                <tr key={b.id} className="hover:bg-zinc-50">
                  <td>
                    <Link href={`/boletos/${b.id}`} className="font-medium hover:underline">
                      {b.sacado.nome}
                    </Link>
                  </td>
                  <td className="font-mono text-xs">{b.nossoNumero}</td>
                  <td>
                    {b.parcela}/{b.totalParcelas}
                  </td>
                  <td>{data(b.vencimento)}</td>
                  <td className="text-right">{brl(b.valor)}</td>
                  <td>
                    <Selo cor={corStatusBoleto[st]}>{nomeStatusBoleto[st]}</Selo>
                    {b.dataPagamento && (
                      <div className="mt-0.5 text-xs text-zinc-500">em {data(b.dataPagamento)}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {b.status === "aberto" && (
                      <span className="inline-flex gap-1">
                        <Botao pequeno variante="sucesso" onClick={() => baixarBoleto(b.id, hojeISO())}>
                          Dar baixa
                        </Botao>
                        <Botao
                          pequeno
                          variante="perigo"
                          onClick={() => confirm("Cancelar este boleto?") && cancelarBoleto(b.id)}
                        >
                          Cancelar
                        </Botao>
                      </span>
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
