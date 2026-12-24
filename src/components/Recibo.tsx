import { Assinatura, Dado, Papel, Secao, classeTabela } from "@/components/Folha";
import { empresa } from "@/lib/config";
import { valorPorExtenso } from "@/lib/extenso";
import { brl, data, descreverForma, hojeISO } from "@/lib/format";
import { saldoPedido, totalPago } from "@/lib/store";
import type { Dados, Pedido } from "@/lib/types";

/** Via do cliente: o que comprou, o que já pagou e o que falta. Sem pagamento, vira comprovante do pedido. */
export function Recibo({ d, pedido: p }: { d: Dados; pedido: Pedido }) {
  const cancelado = p.status === "cancelado";
  const pago = totalPago(d, p.id);
  const saldo = saldoPedido(d, p.id);
  const pagamentos = d.pagamentos
    .filter((x) => x.pedidoId === p.id && x.status === "pago")
    .sort((a, b) => a.data.localeCompare(b.data));
  const boletos = d.boletos
    .filter((b) => b.pedidoId === p.id && b.status === "aberto")
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  return (
    <Papel titulo={pago > 0 ? "Recibo" : "Comprovante de pedido"} pedido={p}>
      {cancelado && (
        <p className="mt-4 border-2 border-black py-1 text-center font-bold uppercase tracking-widest">
          Pedido cancelado
        </p>
      )}

      {pago > 0 && (
        <p className="mt-5 text-base leading-relaxed">
          Recebemos de <strong>{p.cliente.nome}</strong>
          {p.cliente.cpf && <>, CPF {p.cliente.cpf}</>}, a quantia de <strong>{brl(pago)}</strong> (
          {valorPorExtenso(pago)}), referente ao pedido nº {p.numero}.
        </p>
      )}

      <Secao titulo="Pedido">
        <dl className="grid grid-cols-2 gap-4">
          <Dado rotulo="Cliente">{p.cliente.nome}</Dado>
          {p.status === "entregue" ? (
            <Dado rotulo="Retirado">
              {data(p.dataRetirada)}
              {p.retiradoPor && ` por ${p.retiradoPor}`}
            </Dado>
          ) : (
            !cancelado && <Dado rotulo="Previsão de entrega">{data(p.previsaoEntrega)}</Dado>
          )}
        </dl>
        <table className={`mt-3 ${classeTabela}`}>
          <tbody>
            {(p.armacao || p.valorArmacao > 0) && (
              <Valor rotulo={`Armação${p.armacao && `: ${p.armacao}`}`}>{brl(p.valorArmacao)}</Valor>
            )}
            {(p.lentes || p.valorLentes > 0) && (
              <Valor rotulo={`Lentes${p.lentes && `: ${p.lentes}`}`}>{brl(p.valorLentes)}</Valor>
            )}
            {p.desconto > 0 && (
              <Valor
                rotulo={`Desconto (${p.descontoPercentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%)`}
              >
                − {brl(p.desconto)}
              </Valor>
            )}
            <Valor rotulo="Total" forte>
              {brl(p.valorTotal)}
            </Valor>
          </tbody>
        </table>
      </Secao>

      <Secao titulo="Pagamentos recebidos">
        {pagamentos.length === 0 ? (
          <p>Nenhum pagamento recebido até agora.</p>
        ) : (
          <table className={classeTabela}>
            <thead>
              <tr>
                <th>Data</th>
                <th>Forma</th>
                <th className="text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {pagamentos.map((x) => (
                <tr key={x.id}>
                  <td>{data(x.data)}</td>
                  <td>{descreverForma(x)}</td>
                  <td className="text-right">{brl(x.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!cancelado && (
          <p className="mt-3 text-right text-base font-bold">
            {saldo > 0 ? `Falta pagar: ${brl(saldo)}` : "Pedido quitado"}
          </p>
        )}
      </Secao>

      {!cancelado && boletos.length > 0 && (
        <Secao titulo="Boletos a pagar (já incluídos no que falta)">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
            {boletos.map((b) => (
              <li key={b.id}>
                Parcela {b.parcela}/{b.totalParcelas} · {data(b.vencimento)} · {brl(b.valor)}
              </li>
            ))}
          </ul>
        </Secao>
      )}

      <div className="break-inside-avoid">
        <p className="mt-6">Emitido em {data(hojeISO())}.</p>
        <div className="mx-auto flex max-w-sm">
          <Assinatura>{empresa.nome}</Assinatura>
        </div>
        <p className="mt-6 text-center text-xs">Este documento não substitui a nota fiscal.</p>
      </div>
    </Papel>
  );
}

function Valor({ rotulo, forte, children }: { rotulo: string; forte?: boolean; children: React.ReactNode }) {
  return (
    <tr className={forte ? "font-bold" : ""}>
      <td className="break-words">{rotulo}</td>
      <td className="w-36 whitespace-nowrap text-right">{children}</td>
    </tr>
  );
}
