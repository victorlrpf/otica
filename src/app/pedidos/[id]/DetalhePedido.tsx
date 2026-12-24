"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AvisarWhatsApp } from "@/components/AvisarWhatsApp";
import { FormBoleto, FormPagamento } from "@/components/Formularios";
import { Botao, Cartao, Carregando, Selo, Tabela, Titulo, Vazio, classeBotao } from "@/components/ui";
import {
  brl,
  corStatusBoleto,
  corStatusPagamento,
  corStatusPedido,
  data,
  descreverForma,
  nomeStatusBoleto,
  nomeStatusPagamento,
  nomeStatusPedido,
} from "@/lib/format";
import { podeEditar } from "@/lib/pedidos";
import {
  cancelarPagamento,
  cancelarPedido,
  marcarPronto,
  saldoPedido,
  statusBoleto,
  totalPago,
  useDados,
  voltarParaProducao,
} from "@/lib/store";

export function DetalhePedido() {
  const { id } = useParams<{ id: string }>();
  const d = useDados();
  const [aba, setAba] = useState<"pagamento" | "boleto" | null>(null);
  if (!d) return <Carregando />;

  const p = d.pedidos.find((x) => x.id === id);
  if (!p) return <Vazio>Pedido não encontrado.</Vazio>;

  const pagos = totalPago(d, p.id);
  const saldo = saldoPedido(d, p.id);
  const pagamentos = d.pagamentos.filter((x) => x.pedidoId === p.id);
  const boletos = d.boletos.filter((x) => x.pedidoId === p.id);
  const ativo = p.status !== "cancelado";

  return (
    <>
      <Titulo
        sub={
          <span className="flex items-center gap-2">
            Pedido #{p.numero} · feito em {data(p.dataPedido)}
            <Selo cor={corStatusPedido[p.status]}>{nomeStatusPedido[p.status]}</Selo>
          </span>
        }
        acoes={
          <>
            {podeEditar(p) && (
              <Link href={`/pedidos/${p.id}/editar`} className={classeBotao("secundario")}>
                Editar
              </Link>
            )}
            {p.status === "producao" && (
              <Botao onClick={() => marcarPronto(p.id)}>Óculos chegou / pronto</Botao>
            )}
            {p.status === "pronto" && (
              <>
                <AvisarWhatsApp pedido={p} />
                <Botao variante="secundario" onClick={() => voltarParaProducao(p.id)}>
                  Voltar p/ produção
                </Botao>
                <Link href={`/retirada?pedido=${p.id}`} className={classeBotao("sucesso")}>
                  Registrar retirada
                </Link>
              </>
            )}
            {(p.status === "producao" || p.status === "pronto") && (
              <Botao
                variante="perigo"
                onClick={() => confirm("Cancelar este pedido? Os boletos em aberto dele também serão cancelados.") && cancelarPedido(p.id)}
              >
                Cancelar pedido
              </Botao>
            )}
          </>
        }
      >
        {p.cliente.nome}
      </Titulo>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid gap-6 lg:col-span-2">
          <Cartao titulo="Óculos e receita">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Info rotulo="Armação">{p.armacao || "—"}</Info>
              <Info rotulo="Lentes">{p.lentes || "—"}</Info>
              <Info rotulo="Previsão de entrega">{data(p.previsaoEntrega)}</Info>
              <Info rotulo="Pronto em">{data(p.dataPronto)}</Info>
              {p.status === "entregue" && (
                <>
                  <Info rotulo="Retirado em">{data(p.dataRetirada)}</Info>
                  <Info rotulo="Retirado por">{p.retiradoPor}</Info>
                </>
              )}
            </dl>
            <table className="mt-5 w-full text-sm">
              <thead className="text-left text-zinc-500">
                <tr>
                  <th className="font-medium" />
                  <th className="font-medium">Esférico</th>
                  <th className="font-medium">Cilíndrico</th>
                  <th className="font-medium">Eixo</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {(["od", "oe"] as const).map((o) => (
                  <tr key={o}>
                    <td className="py-1 font-sans font-semibold uppercase">{o}</td>
                    <td>{p.receita[o].esferico || "—"}</td>
                    <td>{p.receita[o].cilindrico || "—"}</td>
                    <td>{p.receita[o].eixo || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-sm text-zinc-600">
              Adição: {p.receita.adicao || "—"} · DNP: {p.receita.dnp || "—"} · Médico:{" "}
              {p.receita.medico || "—"}
            </p>
            {p.observacoes && (
              <p className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">{p.observacoes}</p>
            )}
          </Cartao>

          <Cartao titulo="Pagamentos">
            {pagamentos.length === 0 ? (
              <Vazio>Nenhum pagamento registrado.</Vazio>
            ) : (
              <Tabela>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Forma</th>
                    <th className="text-right">Valor</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {pagamentos.map((pg) => (
                    <tr key={pg.id}>
                      <td>{data(pg.data)}</td>
                      <td>
                        {descreverForma(pg)}
                        {pg.observacao && <div className="text-xs text-zinc-500">{pg.observacao}</div>}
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
                  ))}
                </tbody>
              </Tabela>
            )}
          </Cartao>

          {boletos.length > 0 && (
            <Cartao titulo="Boletos">
              <ul className="divide-y divide-zinc-100 text-sm">
                {boletos.map((b) => {
                  const st = statusBoleto(b);
                  return (
                    <li key={b.id} className="flex items-center justify-between py-2">
                      <Link href={`/boletos/${b.id}`} className="hover:underline">
                        Parcela {b.parcela}/{b.totalParcelas} · vence {data(b.vencimento)}
                      </Link>
                      <span className="flex items-center gap-3">
                        {brl(b.valor)}
                        <Selo cor={corStatusBoleto[st]}>{nomeStatusBoleto[st]}</Selo>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Cartao>
          )}
        </div>

        <div className="grid content-start gap-6">
          <Cartao titulo="Financeiro">
            <dl className="grid gap-2 text-sm">
              <Linha rotulo="Armação">{brl(p.valorArmacao)}</Linha>
              <Linha rotulo="Lentes">{brl(p.valorLentes)}</Linha>
              {p.desconto > 0 && (
                <Linha
                  rotulo={`Desconto (${p.descontoPercentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%)`}
                >
                  − {brl(p.desconto)}
                </Linha>
              )}
              <Linha rotulo="Total" forte>{brl(p.valorTotal)}</Linha>
              <Linha rotulo="Pago">{brl(pagos)}</Linha>
              <div className="my-1 border-t border-zinc-100" />
              <Linha rotulo="Saldo" forte>
                <span className={saldo > 0 ? "text-amber-700" : "text-emerald-700"}>{brl(saldo)}</span>
              </Linha>
            </dl>
            {ativo && saldo > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Botao variante={aba === "pagamento" ? "primario" : "secundario"} pequeno onClick={() => setAba(aba === "pagamento" ? null : "pagamento")}>
                  Receber pagamento
                </Botao>
                <Botao variante={aba === "boleto" ? "primario" : "secundario"} pequeno onClick={() => setAba(aba === "boleto" ? null : "boleto")}>
                  Gerar boleto
                </Botao>
              </div>
            )}
          </Cartao>

          {aba === "pagamento" && (
            <Cartao titulo="Receber pagamento">
              <FormPagamento d={d} pedidoId={p.id} aoConcluir={() => setAba(null)} />
            </Cartao>
          )}
          {aba === "boleto" && (
            <Cartao titulo="Gerar boleto">
              <FormBoleto d={d} pedidoId={p.id} />
            </Cartao>
          )}

          <Cartao titulo="Imprimir">
            <div className="flex flex-wrap gap-2">
              {ativo && (
                <Link href={`/pedidos/${p.id}/os`} className={classeBotao("secundario", true)}>
                  Ordem de serviço
                </Link>
              )}
              <Link href={`/pedidos/${p.id}/recibo`} className={classeBotao("secundario", true)}>
                {pagos > 0 ? "Recibo" : "Comprovante"}
              </Link>
            </div>
          </Cartao>

          <Cartao titulo="Cliente">
            <dl className="grid gap-2 text-sm">
              <Info rotulo="CPF">{p.cliente.cpf || "—"}</Info>
              <Info rotulo="Telefone">{p.cliente.telefone || "—"}</Info>
              <Info rotulo="Endereço">{p.cliente.endereco || "—"}</Info>
            </dl>
          </Cartao>
        </div>
      </div>
    </>
  );
}

function Info({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{rotulo}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function Linha({ rotulo, children, forte }: { rotulo: string; children: React.ReactNode; forte?: boolean }) {
  return (
    <div className={`flex justify-between ${forte ? "text-base font-semibold" : ""}`}>
      <dt className="text-zinc-600">{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}
