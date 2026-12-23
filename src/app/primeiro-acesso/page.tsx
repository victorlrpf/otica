"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TelaAcesso } from "@/components/TelaAcesso";
import { Botao, Campo, Input } from "@/components/ui";
import { supabaseNavegador } from "@/lib/supabase/cliente";

/** Cadastro do primeiro administrador. Some quando já existe algum usuário. */
export default function PrimeiroAcesso() {
  const supabase = supabaseNavegador();
  const router = useRouter();
  const [permitido, setPermitido] = useState<boolean | null>(null);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    supabase.rpc("existe_usuario").then(({ data }) => setPermitido(data === false));
  }, [supabase]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    setEnviando(true);
    setErro("");
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    setEnviando(false);
    if (error) return setErro(error.message);
    if (data.session) {
      router.replace("/");
      router.refresh();
    } else {
      setAviso("Conta criada. Confirme o e-mail pelo link enviado e depois entre.");
    }
  }

  if (permitido === null) return <p className="py-10 text-center text-sm text-zinc-500">Carregando…</p>;
  if (!permitido) {
    return (
      <TelaAcesso titulo="Primeiro acesso">
        <p className="text-center text-sm text-zinc-600">
          O administrador já foi criado. Novos usuários são cadastrados por ele em “Usuários”.
        </p>
        <Link href="/login" className="mt-4 block text-center text-sm font-medium text-indigo-600 hover:underline">
          Ir para o login
        </Link>
      </TelaAcesso>
    );
  }

  return (
    <TelaAcesso titulo="Criar administrador" sub="Este será o usuário principal da ótica">
      {aviso ? (
        <>
          <p className="text-center text-sm text-emerald-700">{aviso}</p>
          <Link href="/login" className="mt-4 block text-center text-sm font-medium text-indigo-600 hover:underline">
            Ir para o login
          </Link>
        </>
      ) : (
        <form onSubmit={criar} className="grid gap-4">
          <Campo rotulo="Nome">
            <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
          </Campo>
          <Campo rotulo="E-mail">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Campo>
          <Campo rotulo="Senha (mín. 8 caracteres)">
            <Input
              type="password"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </Campo>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <Botao type="submit" disabled={enviando}>
            {enviando ? "Criando…" : "Criar administrador"}
          </Botao>
        </form>
      )}
    </TelaAcesso>
  );
}
