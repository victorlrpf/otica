"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { limparCache } from "@/lib/store";
import { supabaseNavegador } from "@/lib/supabase/cliente";

export type Papel = "admin" | "atendente";

export interface Perfil {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  ativo: boolean;
}

interface Sessao {
  carregando: boolean;
  perfil: Perfil | null;
  ehAdmin: boolean;
  sair: () => Promise<void>;
}

const Contexto = createContext<Sessao>({
  carregando: true,
  perfil: null,
  ehAdmin: false,
  sair: async () => {},
});

export const useSessao = () => useContext(Contexto);

export const ROTAS_PUBLICAS = ["/login", "/primeiro-acesso"];

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const supabase = supabaseNavegador();
  const router = useRouter();
  const caminho = usePathname();
  const [carregando, setCarregando] = useState(true);
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (ativo) {
          setPerfil(null);
          setCarregando(false);
        }
        return;
      }
      const { data: p } = await supabase
        .from("perfis")
        .select("id, nome, email, papel, ativo")
        .eq("id", data.user.id)
        .maybeSingle();
      if (ativo) {
        setPerfil((p as Perfil) ?? null);
        setCarregando(false);
      }
    }
    carregar();
    const { data: sub } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_IN" || evento === "SIGNED_OUT" || evento === "USER_UPDATED") {
        carregar();
      }
    });
    return () => {
      ativo = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  const publica = ROTAS_PUBLICAS.some((r) => caminho.startsWith(r));
  useEffect(() => {
    if (!carregando && !perfil && !publica) router.replace("/login");
  }, [carregando, perfil, publica, router]);

  async function sair() {
    await supabase.auth.signOut();
    limparCache();
    setPerfil(null);
    router.replace("/login");
    router.refresh();
  }

  return (
    <Contexto.Provider
      value={{ carregando, perfil, ehAdmin: perfil?.papel === "admin" && perfil.ativo, sair }}
    >
      {children}
    </Contexto.Provider>
  );
}

/** Bloqueia o conteúdo enquanto carrega, sem sessão, ou para usuário inativo. */
export function Protegido({ children, somenteAdmin = false }: { children: ReactNode; somenteAdmin?: boolean }) {
  const { carregando, perfil, ehAdmin, sair } = useSessao();
  const caminho = usePathname();
  if (ROTAS_PUBLICAS.some((r) => caminho.startsWith(r))) return children;
  if (carregando || !perfil) {
    return <p className="py-10 text-center text-sm text-zinc-500">Carregando…</p>;
  }
  if (!perfil.ativo) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
        <p className="font-semibold">Acesso pendente</p>
        <p className="mt-2">Seu usuário está inativo. Peça a um administrador para liberar o acesso.</p>
        <button onClick={sair} className="mt-4 underline">
          Sair
        </button>
      </div>
    );
  }
  if (somenteAdmin && !ehAdmin) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
        Somente administradores podem acessar esta página.
      </p>
    );
  }
  return children;
}
