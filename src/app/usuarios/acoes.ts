"use server";

import { supabaseAdmin, supabaseServidor } from "@/lib/supabase/servidor";
import type { Papel } from "@/lib/sessao";

type Resultado = { ok: true } | { ok: false, erro: string };

/** Confirma no servidor que quem chamou é um admin ativo. */
async function exigirAdmin() {
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sessão expirada. Entre novamente.");
  const { data: perfil } = await supabase
    .from("perfis")
    .select("papel, ativo")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!perfil?.ativo || perfil.papel !== "admin") {
    throw new Error("Somente administradores podem fazer isso.");
  }
  return { supabase, eu: data.user.id };
}

async function tentar(fn: () => Promise<void>): Promise<Resultado> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}

function validarPapel(papel: string): asserts papel is Papel {
  if (papel !== "admin" && papel !== "atendente") throw new Error("Nível inválido.");
}

export async function criarUsuario(dados: {
  nome: string;
  email: string;
  senha: string;
  papel: string;
}): Promise<Resultado> {
  return tentar(async () => {
    await exigirAdmin();
    validarPapel(dados.papel);
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();
    if (!nome || !email) throw new Error("Informe nome e e-mail.");
    if (dados.senha.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
    const { error } = await supabaseAdmin().auth.admin.createUser({
      email,
      password: dados.senha,
      email_confirm: true,
      user_metadata: { nome },
      app_metadata: { convidado: true, papel: dados.papel },
    });
    if (error) {
      throw new Error(
        error.message.includes("already") ? "Já existe um usuário com este e-mail." : error.message,
      );
    }
  });
}

export async function alterarPapel(id: string, papel: string): Promise<Resultado> {
  return tentar(async () => {
    const { supabase, eu } = await exigirAdmin();
    validarPapel(papel);
    if (id === eu && papel !== "admin") throw new Error("Você não pode tirar seu próprio acesso de administrador.");
    const { error } = await supabase.from("perfis").update({ papel }).eq("id", id);
    if (error) throw new Error(error.message);
  });
}

export async function alterarAtivo(id: string, ativo: boolean): Promise<Resultado> {
  return tentar(async () => {
    const { supabase, eu } = await exigirAdmin();
    if (id === eu && !ativo) throw new Error("Você não pode desativar o próprio usuário.");
    const { error } = await supabase.from("perfis").update({ ativo }).eq("id", id);
    if (error) throw new Error(error.message);
  });
}

export async function redefinirSenha(id: string, senha: string): Promise<Resultado> {
  return tentar(async () => {
    await exigirAdmin();
    if (senha.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
    const { error } = await supabaseAdmin().auth.admin.updateUserById(id, { password: senha });
    if (error) throw new Error(error.message);
  });
}
