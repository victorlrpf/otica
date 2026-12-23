-- Desconto passa a ser informado em porcentagem. A coluna desconto (R$) continua
-- existindo e o total continua calculado pelo banco; a regra abaixo garante que o
-- desconto em R$ é sempre a porcentagem aplicada sobre armação + lentes.
alter table public.pedidos
  add column desconto_percentual numeric(5,2) not null default 0
    check (desconto_percentual >= 0 and desconto_percentual <= 100);

alter table public.pedidos
  add constraint desconto_confere_percentual
    check (desconto = round((valor_armacao + valor_lentes) * desconto_percentual / 100, 2));
