"use client";

import Link from "next/link";
import { AvisarWhatsApp } from "@/components/AvisarWhatsApp";
import { Cartao, Carregando, Selo, Tabela, Titulo, Vazio, classeBotao } from "@/components/ui";
import { brl, corStatusBoleto, data, hojeISO, nomeStatusBoleto } from "@/lib/format";
import { pedidoAtrasado } from "@/lib/pedidos";
import { saldoPedido, statusBoleto, useDados } from "@/lib/store";

export default function Painel() {
  const d = useDados();
  if (!d) return <Carregando />;

  const hoje = hojeISO();
  const mes = hoje.slice(0, 7);
  const producao = d.pedidos.filter((p) => p.status === "producao");
  const prontos = d.pedidos.filter((p) => p.status === "pronto");
  const atrasados = producao.filter((p) => pedidoAtrasado(p, hoje));
  const boletosAbertos = d.boletos.filter((b) => b.status === "aberto");
  const vencidos = boletosAbertos.filter((b) => statusBoleto(b) === "vencido");
  const recebidoMes = d.pagamentos
    .filter((p) => p.status === "pago" && p.data.startsWith(mes))
    .reduce((s, p) => s + p.valor, 0);
  const aReceber = d.pedidos
    .filter((p) => p.status !== "cancelado")
    .reduce((s, p) => s + saldoPedido(d, p.id), 0);

  const proximosBoletos = [...boletosAbertos]
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
    .slice(0, 5);

  return (
    <>
      <Titulo
        sub="Resumo do dia"
        acoes={
          <Link href="/pedidos/novo" className={classeBotao()}>
            + Novo pedido de óculos
          </Link>
        }
      >
        Painel
      </Titulo>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicador rotulo="Em produção" valor={producao.length} detalhe={atrasados.length ? `${atrasados.length} atrasado(s)` : undefined} href="/pedidos" />
        <Indicador rotulo="Prontos p/ retirada" valor={prontos.length} href="/retirada" />
        <Indicador rotulo="Boletos em aberto" valor={boletosAbertos.length} detalhe={vencidos.length ? `${vencidos.length} vencido(s)` : undefined} href="/boletos" />
        <Indicador rotulo="Recebido no mês" valor={brl(recebidoMes)} detalhe={`A receber: ${brl(aReceber)}`} href="/pagamentos" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Cartao titulo="Aguardando retirada">
          {prontos.length === 0 ? (
            <Vazio>Nenhum óculos pronto.</Vazio>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {prontos.map((p) => {
                const saldo = saldoPedido(d, p.id);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link href={`/pedidos/${p.id}`} className="font-medium hover:underline">
                        #{p.numero} · {p.cliente.nome}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        Pronto desde {data(p.dataPronto)} · {p.cliente.telefone}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
                      {saldo > 0 ? (
                        <Selo cor="bg-amber-100 text-amber-800">Saldo {brl(saldo)}</Selo>
                      ) : (
                        <Selo cor="bg-emerald-100 text-emerald-800">Quitado</Selo>
                      )}
                      <AvisarWhatsApp pedido={p} pequeno />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Próximos vencimentos de boleto">
          {proximosBoletos.length === 0 ? (
            <Vazio>Nenhum boleto em aberto.</Vazio>
          ) : (
            <Tabela>
              <tbody>
                {proximosBoletos.map((b) => {
                  const st = statusBoleto(b);
                  return (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/boletos/${b.id}`} className="font-medium hover:underline">
                          {b.sacado.nome}
                        </Link>
                        <div className="text-xs text-zinc-500">
                          Parcela {b.parcela}/{b.totalParcelas}
                        </div>
                      </td>
                      <td>{data(b.vencimento)}</td>
                      <td className="text-right">{brl(b.valor)}</td>
                      <td className="text-right">
                        <Selo cor={corStatusBoleto[st]}>{nomeStatusBoleto[st]}</Selo>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Tabela>
          )}
        </Cartao>
      </div>
    </>
  );
}

function Indicador({
  rotulo,
  valor,
  detalhe,
  href,
}: {
  rotulo: string;
  valor: string | number;
  detalhe?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-colors hover:border-indigo-300"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{rotulo}</p>
      <p className="mt-2 text-2xl font-semibold">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-zinc-500">{detalhe}</p>}
    </Link>
  );
}
