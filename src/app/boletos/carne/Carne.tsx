"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BoletoImpresso } from "@/components/BoletoImpresso";
import { Botao, Carregando, Vazio, classeBotao } from "@/components/ui";
import { brl } from "@/lib/format";
import { useDados } from "@/lib/store";

export function Carne() {
  const pedidoId = useSearchParams().get("pedido");
  const d = useDados();
  if (!d) return <Carregando />;

  const pedido = d.pedidos.find((p) => p.id === pedidoId);
  const boletos = d.boletos
    .filter((b) => b.pedidoId === pedidoId && b.status === "aberto")
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  if (!pedido) return <Vazio>Pedido não encontrado.</Vazio>;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">Carnê · {pedido.cliente.nome}</h1>
          <p className="text-sm text-zinc-500">
            {boletos.length} boleto(s) em aberto · {brl(boletos.reduce((s, b) => s + b.valor, 0))}
          </p>
        </div>
        <div className="flex gap-2">
          <Botao variante="secundario" onClick={() => window.print()}>
            Imprimir todos
          </Botao>
          <Link href={`/pedidos/${pedido.id}`} className={classeBotao("secundario")}>
            Voltar ao pedido
          </Link>
        </div>
      </div>
      {boletos.length === 0 ? (
        <Vazio>Nenhum boleto em aberto para este pedido.</Vazio>
      ) : (
        <div className="grid gap-6 print:block">
          {boletos.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-zinc-200 bg-white shadow-sm print:mb-6 print:break-after-page print:border-0 print:shadow-none"
            >
              <BoletoImpresso boleto={b} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
