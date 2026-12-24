"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TelaAcesso } from "@/components/TelaAcesso";
import { Botao, Campo, Input } from "@/components/ui";
import { empresa } from "@/lib/config";
import { supabaseNavegador } from "@/lib/supabase/cliente";

export default function Login() {
  const supabase = supabaseNavegador();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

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
    <TelaAcesso titulo="Entrar" sub={`Gestão da ${empresa.nome}`}>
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
    </TelaAcesso>
  );
}
