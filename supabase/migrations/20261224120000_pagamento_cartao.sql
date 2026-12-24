-- Cartão de crédito e débito, passados na maquininha da loja e anotados no app.
-- O valor é sempre o total pago; "parcelas" só informa em quantas vezes foi no crédito.
alter table public.pagamentos drop constraint pagamentos_forma_check;
alter table public.pagamentos add constraint pagamentos_forma_check
  check (forma in ('pix','dinheiro','boleto','credito','debito'));

alter table public.pagamentos add column parcelas smallint not null default 1;
alter table public.pagamentos add constraint pagamentos_parcelas_check
  check (parcelas between 1 and 12 and (parcelas = 1 or forma = 'credito'));
