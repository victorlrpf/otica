"use client";

import { useEffect, useSyncExternalStore } from "react";
import { empresa } from "./config";
import { gerarCodigoBarras, linhaDigitavel } from "./boleto";
import { brl, hojeISO, somarMeses } from "./format";
import { STATUS_EDITAVEIS } from "./pedidos";
import { supabaseNavegador } from "./supabase/cliente";
import type { Boleto, Cliente, Dados, FormaPagamento, Pagamento, Pedido, Receita, StatusBoleto } from "./types";

// ---------- cache em memória, carregado do Supabase ----------

let dados: Dados | null = null;
let carregando: Promise<void> | null = null;
const ouvintes = new Set<() => void>();

const avisar = () => ouvintes.forEach((o) => o());

function assinar(cb: () => void) {
  ouvintes.add(cb);
  const aoFocar = () => recarregar();
  window.addEventListener("focus", aoFocar);
  return () => {
    ouvintes.delete(cb);
    window.removeEventListener("focus", aoFocar);
  };
}

/** Busca pedidos, pagamentos e boletos (o RLS só devolve dados a usuários ativos). */
export function recarregar(): Promise<void> {
  carregando ??= (async () => {
    const sb = supabaseNavegador();
    const [pe, pg, bo] = await Promise.all([
      sb.from("pedidos").select("*").order("numero", { ascending: false }),
      sb.from("pagamentos").select("*").order("data", { ascending: false }),
      sb.from("boletos").select("*").order("vencimento"),
    ]);
    const erro = pe.error ?? pg.error ?? bo.error;
    if (erro) throw new Error(erro.message);
    const pagamentos = (pg.data ?? []).map(dePagamento);
    dados = {
      pedidos: (pe.data ?? []).map(dePedido),
      pagamentos,
      boletos: (bo.data ?? []).map((b) => deBoleto(b, pagamentos)),
    };
    avisar();
  })().finally(() => {
    carregando = null;
  });
  return carregando;
}

export function limparCache() {
  dados = null;
  avisar();
}

/** Dados da ótica; null enquanto carrega. */
export function useDados(): Dados | null {
  const atual = useSyncExternalStore(assinar, () => dados, () => null);
  useEffect(() => {
    if (!dados) recarregar().catch((e) => alert(`Erro ao carregar dados: ${e.message}`));
  }, []);
  return atual;
}

/** Executa uma alteração, mostra o erro se falhar e recarrega os dados. */
async function alterar<T>(fn: () => Promise<T>): Promise<T> {
  try {
    const r = await fn();
    await recarregar();
    return r;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    alert(`Não foi possível salvar: ${msg}`);
    throw e;
  }
}

function checar<T extends { error: { message: string } | null }>(r: T): T {
  if (r.error) throw new Error(r.error.message);
  return r;
}

// ---------- conversão banco <-> app ----------

/* eslint-disable @typescript-eslint/no-explicit-any */
function dePedido(r: any): Pedido {
  return {
    id: r.id,
    numero: Number(r.numero),
    cliente: {
      nome: r.cliente_nome,
      cpf: r.cliente_cpf,
      telefone: r.cliente_telefone,
      endereco: r.cliente_endereco,
    },
    armacao: r.armacao,
    valorArmacao: Number(r.valor_armacao),
    lentes: r.lentes,
    valorLentes: Number(r.valor_lentes),
    descontoPercentual: Number(r.desconto_percentual),
    desconto: Number(r.desconto),
    valorTotal: Number(r.valor_total),
    receita: { ...receitaVazia(), ...(r.receita ?? {}) },
    dataPedido: r.data_pedido,
    previsaoEntrega: r.previsao_entrega ?? "",
    status: r.status,
    dataPronto: r.data_pronto ?? undefined,
    dataRetirada: r.data_retirada ?? undefined,
    retiradoPor: r.retirado_por ?? undefined,
    observacoes: r.observacoes,
  };
}

function dePagamento(r: any): Pagamento {
  return {
    id: r.id,
    pedidoId: r.pedido_id,
    valor: Number(r.valor),
    forma: r.forma,
    parcelas: Number(r.parcelas ?? 1),
    data: r.data,
    status: r.status,
    boletoId: r.boleto_id ?? undefined,
    observacao: r.observacao,
  };
}

function deBoleto(r: any, pagamentos: Pagamento[]): Boleto {
  return {
    id: r.id,
    pedidoId: r.pedido_id,
    pagamentoId: pagamentos.find((p) => p.boletoId === r.id)?.id,
    nossoNumero: r.nosso_numero,
    parcela: r.parcela,
    totalParcelas: r.total_parcelas,
    valor: Number(r.valor),
    emissao: r.emissao,
    vencimento: r.vencimento,
    codigoBarras: r.codigo_barras,
    linhaDigitavel: r.linha_digitavel,
    status: r.status,
    dataPagamento: r.data_pagamento ?? undefined,
    sacado: r.sacado,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------- consultas ----------

export function totalPago(d: Dados, pedidoId: string) {
  return d.pagamentos
    .filter((p) => p.pedidoId === pedidoId && p.status === "pago")
    .reduce((s, p) => s + p.valor, 0);
}

export function totalPendente(d: Dados, pedidoId: string) {
  return d.pagamentos
    .filter((p) => p.pedidoId === pedidoId && p.status === "pendente")
    .reduce((s, p) => s + p.valor, 0);
}

/** Pago + pendente: o total do pedido não pode ficar abaixo disso. */
export function totalCobrado(d: Dados, pedidoId: string) {
  return round2(totalPago(d, pedidoId) + totalPendente(d, pedidoId));
}

export function saldoPedido(d: Dados, pedidoId: string) {
  const pedido = d.pedidos.find((p) => p.id === pedidoId);
  if (!pedido) return 0;
  return Math.max(0, round2(pedido.valorTotal - totalPago(d, pedidoId)));
}

/** Valor ainda não coberto por pagamentos pagos ou pendentes (boletos em aberto). */
export function saldoSemCobranca(d: Dados, pedidoId: string) {
  const pedido = d.pedidos.find((p) => p.id === pedidoId);
  if (!pedido) return 0;
  return Math.max(
    0,
    round2(pedido.valorTotal - totalPago(d, pedidoId) - totalPendente(d, pedidoId)),
  );
}

export function statusBoleto(b: Boleto): StatusBoleto | "vencido" {
  if (b.status === "aberto" && b.vencimento < hojeISO()) return "vencido";
  return b.status;
}

function round2(v: number) {
  return Math.round(v * 100) / 100;
}

/** Desconto em R$ para uma porcentagem, arredondado em centavos como o banco confere. */
export function valorDoDesconto(subtotal: number, percentual: number) {
  return Math.round(Number((round2(subtotal) * round2(percentual)).toFixed(6))) / 100;
}

// ---------- ações ----------

export interface NovoPedido {
  cliente: Cliente;
  armacao: string;
  valorArmacao: number;
  lentes: string;
  valorLentes: number;
  /** Porcentagem de desconto (0 a 100) */
  descontoPercentual: number;
  receita: Receita;
  dataPedido: string;
  previsaoEntrega: string;
  observacoes: string;
}

function linhaPedido(input: NovoPedido) {
  return {
    cliente_nome: input.cliente.nome.trim(),
    cliente_cpf: input.cliente.cpf,
    cliente_telefone: input.cliente.telefone,
    cliente_endereco: input.cliente.endereco ?? "",
    armacao: input.armacao,
    valor_armacao: round2(input.valorArmacao),
    lentes: input.lentes,
    valor_lentes: round2(input.valorLentes),
    desconto_percentual: round2(input.descontoPercentual),
    desconto: valorDoDesconto(input.valorArmacao + input.valorLentes, input.descontoPercentual),
    receita: input.receita,
    data_pedido: input.dataPedido,
    previsao_entrega: input.previsaoEntrega || null,
    observacoes: input.observacoes,
  };
}

export function criarPedido(input: NovoPedido): Promise<string> {
  return alterar(async () => {
    const { data } = checar(
      await supabaseNavegador().from("pedidos").insert(linhaPedido(input)).select("id").single(),
    );
    return data!.id as string;
  });
}

export const avisoTotalMinimo = (minimo: number) =>
  `O total não pode ficar abaixo de ${brl(minimo)}, que já foi pago ou está em boletos em aberto. ` +
  "Estorne o pagamento ou cancele o boleto antes.";

/**
 * Corrige um pedido em produção ou pronto. Os boletos em aberto recebem os dados novos do cliente;
 * os já pagos ficam como foram emitidos.
 */
export function editarPedido(id: string, input: NovoPedido): Promise<void> {
  return alterar(async () => {
    const sb = supabaseNavegador();
    // confere no banco, e não no cache: outra pessoa pode ter recebido um pagamento agora
    const { data: cobrancas } = checar(
      await sb.from("pagamentos").select("valor").eq("pedido_id", id).in("status", ["pago", "pendente"]),
    );
    const minimo = round2((cobrancas ?? []).reduce((s, c) => s + Number(c.valor), 0));
    const linha = linhaPedido(input);
    if (round2(linha.valor_armacao + linha.valor_lentes - linha.desconto) < minimo) {
      throw new Error(avisoTotalMinimo(minimo));
    }
    const { data } = checar(
      await sb.from("pedidos").update(linha).eq("id", id).in("status", STATUS_EDITAVEIS).select("id"),
    );
    if (!data?.length) {
      throw new Error("o pedido não foi alterado. Ele pode ter sido entregue ou cancelado, ou você está sem acesso.");
    }
    checar(
      await sb
        .from("boletos")
        .update({ sacado: { ...input.cliente, nome: linha.cliente_nome } })
        .eq("pedido_id", id)
        .eq("status", "aberto"),
    );
  });
}
function mudarPedido(id: string, patch: Record<string, unknown>) {
  return alterar(async () => {
    await atualizarPedido(id, patch);
  });
}

async function atualizarPedido(id: string, patch: Record<string, unknown>) {
  const { data } = checar(
    await supabaseNavegador().from("pedidos").update(patch).eq("id", id).select("id"),
  );
  // o RLS não devolve erro quando bloqueia: apenas não altera nenhuma linha
  if (!data?.length) throw new Error("o pedido não foi alterado. Verifique seu acesso e tente de novo.");
}

export const marcarPronto = (id: string) =>
  mudarPedido(id, { status: "pronto", data_pronto: hojeISO() });

export const voltarParaProducao = (id: string) =>
  mudarPedido(id, { status: "producao", data_pronto: null });

export const registrarRetirada = (id: string, retiradoPor: string, dataRetirada: string) =>
  mudarPedido(id, { status: "entregue", retirado_por: retiradoPor, data_retirada: dataRetirada });

/**
 * Cancela o pedido e as cobranças ainda em aberto; o que já foi pago fica como está.
 * O pedido é o último passo: se algo falhar antes, ele continua ativo e dá para repetir.
 */
export function cancelarPedido(id: string) {
  return alterar(async () => {
    const sb = supabaseNavegador();
    checar(
      await sb.from("boletos").update({ status: "cancelado" }).eq("pedido_id", id).eq("status", "aberto"),
    );
    checar(
      await sb.from("pagamentos").update({ status: "cancelado" }).eq("pedido_id", id).eq("status", "pendente"),
    );
    await atualizarPedido(id, { status: "cancelado" });
  });
}

export interface NovoPagamento {
  pedidoId: string;
  valor: number;
  /** "boleto" aqui = cliente pagou um boleto bancário (registro manual) */
  forma: FormaPagamento;
  /** Só vale para crédito; nas outras formas grava 1 */
  parcelas: number;
  data: string;
  observacao: string;
}

export function registrarPagamento(input: NovoPagamento) {
  return alterar(async () => {
    checar(
      await supabaseNavegador().from("pagamentos").insert({
        pedido_id: input.pedidoId,
        valor: round2(input.valor),
        forma: input.forma,
        parcelas: input.forma === "credito" ? input.parcelas : 1,
        data: input.data,
        status: "pago",
        observacao: input.observacao,
      }),
    );
  });
}

export function cancelarPagamento(id: string) {
  return alterar(async () => {
    const sb = supabaseNavegador();
    const { data } = checar(
      await sb.from("pagamentos").update({ status: "cancelado" }).eq("id", id).select("boleto_id").single(),
    );
    if (data?.boleto_id) {
      checar(await sb.from("boletos").update({ status: "cancelado" }).eq("id", data.boleto_id));
    }
  });
}

export interface NovosBoletos {
  pedidoId: string;
  valorTotal: number;
  parcelas: number;
  primeiroVencimento: string;
}

/** Gera um boleto por parcela (carnê) e um pagamento pendente para cada. */
export function gerarBoletos(input: NovosBoletos, d: Dados): Promise<string[]> {
  return alterar(async () => {
    const pedido = d.pedidos.find((p) => p.id === input.pedidoId);
    if (!pedido) throw new Error("Pedido não encontrado");
    const n = Math.min(12, Math.max(1, Math.floor(input.parcelas)));
    const sb = supabaseNavegador();
    const { data: primeiro } = checar(await sb.rpc("reservar_nosso_numero", { qtd: n }));

    const centavos = Math.round(input.valorTotal * 100);
    const base = Math.floor(centavos / n);
    const resto = centavos - base * n;

    const linhas = Array.from({ length: n }, (_, i) => {
      const valor = (base + (i === 0 ? resto : 0)) / 100;
      const vencimento = somarMeses(input.primeiroVencimento, i);
      const nossoNumero = String(Number(primeiro) + i).padStart(8, "0");
      const codigoBarras = gerarCodigoBarras({
        banco: empresa.banco,
        agencia: empresa.agencia,
        conta: empresa.conta,
        carteira: empresa.carteira,
        nossoNumero,
        valor,
        vencimento,
      });
      return {
        pedido_id: pedido.id,
        nosso_numero: nossoNumero,
        parcela: i + 1,
        total_parcelas: n,
        valor,
        emissao: hojeISO(),
        vencimento,
        codigo_barras: codigoBarras,
        linha_digitavel: linhaDigitavel(codigoBarras),
        status: "aberto",
        sacado: pedido.cliente,
      };
    });

    const { data: criados } = checar(await sb.from("boletos").insert(linhas).select("id, parcela, valor, vencimento"));
    const lista = (criados ?? []).sort((a, b) => a.parcela - b.parcela);
    checar(
      await sb.from("pagamentos").insert(
        lista.map((b) => ({
          pedido_id: pedido.id,
          valor: b.valor,
          forma: "boleto",
          data: b.vencimento,
          status: "pendente",
          boleto_id: b.id,
          observacao: n > 1 ? `Boleto parcela ${b.parcela}/${n}` : "Boleto",
        })),
      ),
    );
    return lista.map((b) => b.id as string);
  });
}

export function baixarBoleto(id: string, dataPagamento: string) {
  return alterar(async () => {
    const sb = supabaseNavegador();
    checar(await sb.from("boletos").update({ status: "pago", data_pagamento: dataPagamento }).eq("id", id));
    checar(await sb.from("pagamentos").update({ status: "pago", data: dataPagamento }).eq("boleto_id", id));
  });
}

export function cancelarBoleto(id: string) {
  return alterar(async () => {
    const sb = supabaseNavegador();
    checar(await sb.from("boletos").update({ status: "cancelado" }).eq("id", id));
    checar(await sb.from("pagamentos").update({ status: "cancelado" }).eq("boleto_id", id));
  });
}

export function receitaVazia(): Receita {
  const g = { esferico: "", cilindrico: "", eixo: "" };
  return { od: { ...g }, oe: { ...g }, adicao: "", dnp: "", medico: "" };
}
