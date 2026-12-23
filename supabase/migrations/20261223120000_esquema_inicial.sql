-- Esquema da ótica (aplicado no projeto Supabase "otica").
-- Perfis de usuário (nível de acesso)
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text not null default '',
  papel text not null default 'atendente' check (papel in ('admin','atendente')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Primeiro usuário vira admin; demais só ficam ativos se criados por um admin
-- (app_metadata.convidado = true, que o usuário não consegue definir sozinho).
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ja_existe boolean;
begin
  select exists(select 1 from public.perfis) into ja_existe;
  insert into public.perfis (id, nome, email, papel, ativo)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', ''),
    coalesce(new.email, ''),
    case
      when not ja_existe then 'admin'
      when new.raw_app_meta_data->>'papel' = 'admin' then 'admin'
      else 'atendente'
    end,
    (not ja_existe) or coalesce((new.raw_app_meta_data->>'convidado')::boolean, false)
  );
  return new;
end $$;

create trigger ao_criar_usuario
after insert on auth.users
for each row execute function public.criar_perfil();

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.usuario_ativo()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.perfis where id = (select auth.uid()) and ativo);
$$;

create or replace function privado.eh_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.perfis where id = (select auth.uid()) and ativo and papel = 'admin');
$$;

revoke execute on function privado.usuario_ativo() from public, anon;
revoke execute on function privado.eh_admin() from public, anon;
grant execute on function privado.usuario_ativo() to authenticated;
grant execute on function privado.eh_admin() to authenticated;

-- Usado na tela de login para oferecer "criar primeiro administrador"
create or replace function public.existe_usuario()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.perfis);
$$;
grant execute on function public.existe_usuario() to anon, authenticated;

-- Pedidos de óculos
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  cliente_nome text not null,
  cliente_cpf text not null default '',
  cliente_telefone text not null default '',
  cliente_endereco text not null default '',
  armacao text not null default '',
  valor_armacao numeric(10,2) not null default 0 check (valor_armacao >= 0),
  lentes text not null default '',
  valor_lentes numeric(10,2) not null default 0 check (valor_lentes >= 0),
  desconto numeric(10,2) not null default 0 check (desconto >= 0),
  valor_total numeric(10,2) generated always as (valor_armacao + valor_lentes - desconto) stored,
  receita jsonb not null default '{}'::jsonb,
  data_pedido date not null default current_date,
  previsao_entrega date,
  status text not null default 'producao' check (status in ('producao','pronto','entregue','cancelado')),
  data_pronto date,
  data_retirada date,
  retirado_por text,
  observacoes text not null default '',
  criado_por uuid references public.perfis(id) default auth.uid(),
  criado_em timestamptz not null default now(),
  constraint desconto_ate_total check (desconto <= valor_armacao + valor_lentes)
);

-- Boletos
create sequence public.nosso_numero_seq;

create table public.boletos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  nosso_numero text not null unique,
  parcela int not null default 1,
  total_parcelas int not null default 1,
  valor numeric(10,2) not null check (valor > 0),
  emissao date not null default current_date,
  vencimento date not null,
  codigo_barras text not null,
  linha_digitavel text not null,
  status text not null default 'aberto' check (status in ('aberto','pago','cancelado')),
  data_pagamento date,
  sacado jsonb not null default '{}'::jsonb,
  asaas_id text,
  criado_em timestamptz not null default now()
);
create index on public.boletos (pedido_id);

-- Pagamentos
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  forma text not null check (forma in ('pix','dinheiro','boleto')),
  data date not null default current_date,
  status text not null default 'pago' check (status in ('pago','pendente','cancelado')),
  boleto_id uuid references public.boletos(id) on delete set null,
  observacao text not null default '',
  registrado_por uuid references public.perfis(id) default auth.uid(),
  criado_em timestamptz not null default now()
);
create index on public.pagamentos (pedido_id);
create index on public.pagamentos (boleto_id);
create index on public.pedidos (criado_por);
create index on public.pagamentos (registrado_por);

-- Reserva números sequenciais para boletos
create or replace function public.reservar_nosso_numero(qtd int)
returns bigint language plpgsql security definer set search_path = '' as $$
declare primeiro bigint;
begin
  if not privado.usuario_ativo() then raise exception 'sem permissão'; end if;
  if qtd < 1 or qtd > 24 then raise exception 'quantidade inválida'; end if;
  primeiro := nextval('public.nosso_numero_seq');
  perform setval('public.nosso_numero_seq', primeiro + qtd - 1);
  return primeiro;
end $$;
revoke execute on function public.reservar_nosso_numero(int) from public, anon;
grant execute on function public.reservar_nosso_numero(int) to authenticated;
revoke execute on function public.criar_perfil() from public, anon, authenticated;

-- RLS: só usuários ativos acessam; exclusões só admin.
alter table public.perfis enable row level security;
alter table public.pedidos enable row level security;
alter table public.boletos enable row level security;
alter table public.pagamentos enable row level security;

create policy "perfis: ver (ativos)" on public.perfis for select to authenticated
  using ((select privado.usuario_ativo()) or id = (select auth.uid()));
create policy "perfis: admin altera" on public.perfis for update to authenticated
  using ((select privado.eh_admin())) with check ((select privado.eh_admin()));

create policy "pedidos: ver" on public.pedidos for select to authenticated using ((select privado.usuario_ativo()));
create policy "pedidos: criar" on public.pedidos for insert to authenticated with check ((select privado.usuario_ativo()));
create policy "pedidos: alterar" on public.pedidos for update to authenticated using ((select privado.usuario_ativo())) with check ((select privado.usuario_ativo()));
create policy "pedidos: excluir (admin)" on public.pedidos for delete to authenticated using ((select privado.eh_admin()));

create policy "boletos: ver" on public.boletos for select to authenticated using ((select privado.usuario_ativo()));
create policy "boletos: criar" on public.boletos for insert to authenticated with check ((select privado.usuario_ativo()));
create policy "boletos: alterar" on public.boletos for update to authenticated using ((select privado.usuario_ativo())) with check ((select privado.usuario_ativo()));
create policy "boletos: excluir (admin)" on public.boletos for delete to authenticated using ((select privado.eh_admin()));

create policy "pagamentos: ver" on public.pagamentos for select to authenticated using ((select privado.usuario_ativo()));
create policy "pagamentos: criar" on public.pagamentos for insert to authenticated with check ((select privado.usuario_ativo()));
create policy "pagamentos: alterar" on public.pagamentos for update to authenticated using ((select privado.usuario_ativo())) with check ((select privado.usuario_ativo()));
create policy "pagamentos: excluir (admin)" on public.pagamentos for delete to authenticated using ((select privado.eh_admin()));
