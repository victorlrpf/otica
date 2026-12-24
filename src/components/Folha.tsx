"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Botao, classeBotao } from "@/components/ui";
import { empresa } from "@/lib/config";
import { data } from "@/lib/format";
import type { Pedido } from "@/lib/types";

/** Tela de impressão: a barra com os botões não sai no papel; a folha sai em A4. */
export function TelaImpressao({
  titulo,
  pedido,
  opcoes,
  children,
}: {
  titulo: string;
  pedido: Pedido;
  opcoes?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">{titulo}</h1>
          <p className="text-sm text-zinc-500">
            Pedido #{pedido.numero} · {pedido.cliente.nome}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {opcoes}
          <Botao onClick={() => window.print()}>Imprimir / PDF</Botao>
          <Link href={`/pedidos/${pedido.id}`} className={classeBotao("secundario")}>
            Voltar ao pedido
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        {children}
      </div>
    </>
  );
}

/** Papel com o cabeçalho da ótica. Só preto no branco: o navegador costuma tirar as cores ao imprimir. */
export function Papel({ titulo, pedido, children }: { titulo: string; pedido: Pedido; children: ReactNode }) {
  return (
    <article className="mx-auto w-full min-w-[560px] max-w-[780px] bg-white p-6 text-sm text-black print:min-w-0 print:max-w-none print:p-0">
      <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-3">
        <div>
          <p className="text-lg font-bold">{empresa.nome}</p>
          <p className="text-xs">CNPJ {empresa.cnpj}</p>
          <p className="text-xs">{empresa.endereco}</p>
        </div>
        <div className="text-right">
          <h2 className="text-lg font-bold uppercase">{titulo}</h2>
          <p className="font-semibold">Pedido nº {pedido.numero}</p>
          <p className="text-xs">Feito em {data(pedido.dataPedido)}</p>
        </div>
      </header>
      {children}
    </article>
  );
}

export function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-5 break-inside-avoid">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide">{titulo}</h3>
      {children}
    </section>
  );
}

export function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs">{rotulo}</dt>
      <dd className="break-words font-semibold">{children}</dd>
    </div>
  );
}

export function Assinatura({ children }: { children: ReactNode }) {
  return <p className="mt-14 flex-1 border-t border-black pt-1 text-center text-xs">{children}</p>;
}

export const classeTabela =
  "w-full border-collapse text-left [&_td]:border [&_td]:border-black [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-black [&_th]:px-3 [&_th]:py-1.5 [&_th]:font-semibold print:[&_td]:py-1 print:[&_th]:py-1";
