"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TelaAcesso } from "@/components/TelaAcesso";
import { Botao, Campo, Input } from "@/components/ui";
import { supabaseNavegador } from "@/lib/supabase/cliente";

export default function Login() {
  const supabase = supabaseNavegador();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [semUsuarios, setSemUsuarios] = useState(false);

  useEffect(() => {
    supabase.rpc("existe_usuario").then(({ data }) => setSemUsuarios(data === false));
  }, [supabase]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) {
      setErro(
        error.message.includes("Email not confirmed")
          ? "Confirme seu e-mail pelo link enviado antes de entrar."
          : "E-mail ou senha inválidos.",
      );
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <TelaAcesso titulo="Entrar" sub="Gestão da ótica">
      <form onSubmit={entrar} className="grid gap-4">
        <Campo rotulo="E-mail">
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Campo>
        <Campo rotulo="Senha">
          <Input
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </Campo>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Botao>
      </form>
      {semUsuarios && (
        <p className="mt-5 border-t border-zinc-100 pt-4 text-center text-sm text-zinc-600">
          Nenhum usuário cadastrado ainda.{" "}
          <Link href="/primeiro-acesso" className="font-medium text-indigo-600 hover:underline">
            Criar o primeiro administrador
          </Link>
        </p>
      )}
    </TelaAcesso>
  );
}
