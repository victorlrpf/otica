"use client";

import { useCallback, useEffect, useState } from "react";
import { Botao, Campo, Cartao, Carregando, Input, Select, Selo, Tabela, Titulo } from "@/components/ui";
import { Protegido, useSessao, type Perfil } from "@/lib/sessao";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import { alterarAtivo, alterarPapel, criarUsuario, redefinirSenha } from "./acoes";

export default function Page() {
  return (
    <Protegido somenteAdmin>
      <Usuarios />
    </Protegido>
  );
}

function Usuarios() {
  const supabase = supabaseNavegador();
  const { perfil: eu } = useSessao();
  const [lista, setLista] = useState<Perfil[] | null>(null);
  const [novo, setNovo] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const carregar = useCallback(async () => {
    const { data } = await supabase
      .from("perfis")
      .select("id, nome, email, papel, ativo")
      .order("nome");
    setLista((data as Perfil[]) ?? []);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  async function executar(promessa: Promise<{ ok: boolean; erro?: string }>, sucesso: string) {
    const r = await promessa;
    setMsg(r.ok ? { tipo: "ok", texto: sucesso } : { tipo: "erro", texto: r.erro ?? "Erro" });
    if (r.ok) await carregar();
    return r.ok;
  }

  if (!lista) return <Carregando />;

  return (
    <>
      <Titulo
        sub="Quem pode acessar o sistema e com qual nível"
        acoes={<Botao onClick={() => setNovo(!novo)}>{novo ? "Fechar" : "+ Novo usuário"}</Botao>}
      >
        Usuários
      </Titulo>

      {msg && (
        <p
          className={`mb-4 rounded-lg px-4 py-2 text-sm ${
            msg.tipo === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.texto}
        </p>
      )}

      {novo && (
        <Cartao titulo="Novo usuário" className="mb-6">
          <FormNovoUsuario
            aoCriar={async (dados) => {
              const ok = await executar(criarUsuario(dados), `Usuário ${dados.email} criado.`);
              if (ok) setNovo(false);
              return ok;
            }}
          />
        </Cartao>
      )}

      {/* Celular: cartões */}
      <ul className="grid gap-3 md:hidden">
        {lista.map((u) => {
          const souEu = u.id === eu?.id;
          return (
            <li key={u.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {u.nome || "—"} {souEu && <span className="text-xs text-zinc-500">(você)</span>}
                  </p>
                  <p className="truncate text-xs text-zinc-500">{u.email}</p>
                </div>
                <SeloSituacao ativo={u.ativo} />
              </div>
              <div className="mt-3">
                <SeletorNivel u={u} souEu={souEu} executar={executar} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <AcoesUsuario u={u} souEu={souEu} executar={executar} />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Telas maiores: tabela */}
      <div className="hidden md:block">
        <Tabela>
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>Nível</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((u) => {
              const souEu = u.id === eu?.id;
              return (
                <tr key={u.id}>
                  <td className="font-medium">
                    {u.nome || "—"} {souEu && <span className="text-xs text-zinc-500">(você)</span>}
                  </td>
                  <td>{u.email}</td>
                  <td className="w-48">
                    <SeletorNivel u={u} souEu={souEu} executar={executar} />
                  </td>
                  <td>
                    <SeloSituacao ativo={u.ativo} />
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <span className="inline-flex gap-1">
                      <AcoesUsuario u={u} souEu={souEu} executar={executar} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Tabela>
      </div>

      <p className="mt-4 text-xs text-zinc-500">
        Administrador: tudo, inclusive usuários e exclusões. Atendente: pedidos, retirada, pagamentos e boletos.
      </p>
    </>
  );
}

type Executar = (p: Promise<{ ok: boolean; erro?: string }>, sucesso: string) => Promise<boolean>;

function SeloSituacao({ ativo }: { ativo: boolean }) {
  return (
    <Selo cor={ativo ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600"}>
      {ativo ? "Ativo" : "Inativo"}
    </Selo>
  );
}

function SeletorNivel({ u, souEu, executar }: { u: Perfil; souEu: boolean; executar: Executar }) {
  return (
    <Select
      value={u.papel}
      disabled={souEu}
      aria-label={`Nível de ${u.nome || u.email}`}
      className="py-1.5"
      onChange={(e) => executar(alterarPapel(u.id, e.target.value), "Nível atualizado.")}
    >
      <option value="atendente">Atendente</option>
      <option value="admin">Administrador</option>
    </Select>
  );
}

function AcoesUsuario({ u, souEu, executar }: { u: Perfil; souEu: boolean; executar: Executar }) {
  return (
    <>
      <Botao
        pequeno
        variante="secundario"
        onClick={() => {
          const s = prompt(`Nova senha para ${u.email} (mín. 8 caracteres):`);
          if (s) executar(redefinirSenha(u.id, s), "Senha redefinida.");
        }}
      >
        Redefinir senha
      </Botao>
      {!souEu && (
        <Botao
          pequeno
          variante={u.ativo ? "perigo" : "sucesso"}
          onClick={() => executar(alterarAtivo(u.id, !u.ativo), u.ativo ? "Usuário desativado." : "Usuário ativado.")}
        >
          {u.ativo ? "Desativar" : "Ativar"}
        </Botao>
      )}
    </>
  );
}

function FormNovoUsuario({
  aoCriar,
}: {
  aoCriar: (d: { nome: string; email: string; senha: string; papel: string }) => Promise<boolean>;
}) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [papel, setPapel] = useState("atendente");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    await aoCriar({ nome, email, senha, papel });
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} className="grid gap-4 sm:grid-cols-2">
      <Campo rotulo="Nome">
        <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
      </Campo>
      <Campo rotulo="E-mail">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Campo>
      <Campo rotulo="Senha inicial (mín. 8)">
        <Input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
      </Campo>
      <Campo rotulo="Nível de acesso">
        <Select value={papel} onChange={(e) => setPapel(e.target.value)}>
          <option value="atendente">Atendente</option>
          <option value="admin">Administrador</option>
        </Select>
      </Campo>
      <div className="sm:col-span-2">
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Criando…" : "Criar usuário"}
        </Botao>
      </div>
    </form>
  );
}
