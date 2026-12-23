"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROTAS_PUBLICAS, useSessao } from "@/lib/sessao";

const itens = [
  { href: "/", rotulo: "Painel" },
  { href: "/pedidos", rotulo: "Óculos" },
  { href: "/retirada", rotulo: "Retirada" },
  { href: "/pagamentos", rotulo: "Pagamentos" },
  { href: "/boletos", rotulo: "Boletos" },
  { href: "/usuarios", rotulo: "Usuários", admin: true },
];

export function Navegacao() {
  const caminho = usePathname();
  const { perfil, ehAdmin, sair } = useSessao();
  if (ROTAS_PUBLICAS.some((r) => caminho.startsWith(r))) return null;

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
          {itens
            .filter((i) => !i.admin || ehAdmin)
            .map((i) => {
              const ativo = i.href === "/" ? caminho === "/" : caminho.startsWith(i.href);
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                    ativo ? "bg-indigo-50 text-indigo-700" : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {i.rotulo}
                </Link>
              );
            })}
        </nav>
        {perfil && (
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-right leading-tight">
              <span className="block font-medium">{perfil.nome || perfil.email}</span>
              <span className="block text-xs text-zinc-500">
                {perfil.papel === "admin" ? "Administrador" : "Atendente"}
              </span>
            </span>
            <button
              onClick={sair}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Sair
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
