"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { empresa } from "@/lib/config";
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
  const [aberto, setAberto] = useState(false);
  const [caminhoAberto, setCaminhoAberto] = useState(caminho);
  // fecha o menu do celular ao trocar de página
  if (caminho !== caminhoAberto) {
    setCaminhoAberto(caminho);
    setAberto(false);
  }
  if (ROTAS_PUBLICAS.some((r) => caminho.startsWith(r))) return null;

  const links = itens
    .filter((i) => !i.admin || ehAdmin)
    .map((i) => {
      const ativo = i.href === "/" ? caminho === "/" : caminho.startsWith(i.href);
      return (
        <Link
          key={i.href}
          href={i.href}
          aria-current={ativo ? "page" : undefined}
          className={`rounded-lg px-3 py-2 font-medium transition-colors md:py-1.5 ${
            ativo ? "bg-indigo-50 text-indigo-700" : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          {i.rotulo}
        </Link>
      );
    });

  const usuario = perfil && (
    <span className="min-w-0 leading-tight">
      <span className="block truncate font-medium">{perfil.nome || perfil.email}</span>
      <span className="block text-xs text-zinc-500">
        {perfil.papel === "admin" ? "Administrador" : "Atendente"}
      </span>
    </span>
  );

  const botaoSair = (
    <button
      onClick={sair}
      className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
    >
      Sair
    </button>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="6.5" cy="14" r="3.5" />
              <circle cx="17.5" cy="14" r="3.5" />
              <path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6" />
            </svg>
          </span>
          {empresa.nome}
        </Link>

        <nav className="hidden flex-wrap gap-1 text-sm md:flex">{links}</nav>

        {perfil && (
          <div className="ml-auto hidden items-center gap-3 text-right text-sm md:flex">
            {usuario}
            {botaoSair}
          </div>
        )}

        <button
          type="button"
          onClick={() => setAberto(!aberto)}
          aria-expanded={aberto}
          aria-controls="menu-celular"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="ml-auto grid h-10 w-10 place-items-center rounded-lg text-zinc-700 hover:bg-zinc-100 md:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
            {aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {aberto && (
        <div id="menu-celular" className="border-t border-zinc-200 px-4 pb-4 pt-2 md:hidden">
          <nav className="grid gap-1 text-sm">{links}</nav>
          {perfil && (
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-sm">
              {usuario}
              {botaoSair}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
