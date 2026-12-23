"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", rotulo: "Painel" },
  { href: "/pedidos", rotulo: "Óculos" },
  { href: "/retirada", rotulo: "Retirada" },
  { href: "/pagamentos", rotulo: "Pagamentos" },
  { href: "/boletos", rotulo: "Boletos" },
];

export function Navegacao() {
  const caminho = usePathname();
  return (
    <header className="border-b border-zinc-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="6.5" cy="14" r="3.5" />
              <circle cx="17.5" cy="14" r="3.5" />
              <path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6" />
            </svg>
          </span>
          Ótica
        </Link>
        <nav className="flex flex-wrap gap-1 text-sm">
          {itens.map((i) => {
            const ativo =
              i.href === "/" ? caminho === "/" : caminho.startsWith(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  ativo
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {i.rotulo}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
