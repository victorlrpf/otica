import { Assinatura, Dado, Papel, Secao, classeTabela } from "@/components/Folha";
import { data } from "@/lib/format";
import type { Pedido } from "@/lib/types";

/**
 * Via que acompanha os óculos no laboratório. Sai da loja, então não leva
 * valores, CPF, telefone nem endereço do cliente.
 */
export function OrdemServico({ pedido: p, comObservacoes = true }: { pedido: Pedido; comObservacoes?: boolean }) {
  return (
    <Papel titulo="Ordem de serviço" pedido={p}>
      <Secao titulo="Pedido">
        <dl className="grid grid-cols-2 gap-4">
          <Dado rotulo="Cliente">{p.cliente.nome}</Dado>
          <Dado rotulo="Previsão de entrega ao cliente">{data(p.previsaoEntrega)}</Dado>
        </dl>
      </Secao>

      <Secao titulo="Receita">
        <table className={classeTabela}>
          <thead>
            <tr>
              <th>Olho</th>
              <th>Esférico</th>
              <th>Cilíndrico</th>
              <th>Eixo</th>
            </tr>
          </thead>
          <tbody className="text-base">
            {(["od", "oe"] as const).map((olho) => (
              <tr key={olho}>
                <th scope="row">{olho === "od" ? "OD (direito)" : "OE (esquerdo)"}</th>
                <td>{p.receita[olho].esferico || "—"}</td>
                <td>{p.receita[olho].cilindrico || "—"}</td>
                <td>{p.receita[olho].eixo ? `${p.receita[olho].eixo}°` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="mt-3 grid grid-cols-3 gap-4">
          <Dado rotulo="Adição">{p.receita.adicao || "—"}</Dado>
          <Dado rotulo="DNP (OD/OE)">{p.receita.dnp || "—"}</Dado>
          <Dado rotulo="Médico">{p.receita.medico || "—"}</Dado>
        </dl>
      </Secao>

      <Secao titulo="Óculos">
        <dl className="grid gap-3">
          <Dado rotulo="Armação">{p.armacao || "—"}</Dado>
          <Dado rotulo="Lentes">{p.lentes || "—"}</Dado>
        </dl>
      </Secao>

      {comObservacoes && p.observacoes && (
        <Secao titulo="Observações">
          <p className="whitespace-pre-wrap break-words border border-black p-3">{p.observacoes}</p>
        </Secao>
      )}

      <div className="flex break-inside-avoid gap-10">
        <Assinatura>Enviado pela ótica — data e assinatura</Assinatura>
        <Assinatura>Recebido pelo laboratório — data e assinatura</Assinatura>
      </div>
    </Papel>
  );
}
