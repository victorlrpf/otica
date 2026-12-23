"use client";

import { useSyncExternalStore } from "react";
import { empresa } from "./config";
import { gerarCodigoBarras, linhaDigitavel } from "./boleto";
import { hojeISO, somarDias, somarMeses } from "./format";
import type {
  Boleto,
  Cliente,
  Dados,
  FormaPagamento,
  Pagamento,
  Pedido,
  Receita,
  StatusBoleto,
} from "./types";

const CHAVE = "otica:dados:v1";

const vazio: Dados = {
  pedidos: [],
  pagamentos: [],
  boletos: [],
  proximoPedido: 1,
  proximoNossoNumero: 1,
};

let dados: Dados | null = null;
const ouvintes = new Set<() => void>();

function uid() {
  return crypto.randomUUID();
}

function carregar(): Dados {
  if (dados) return dados;
  try {
    const bruto = localStorage.getItem(CHAVE);
    dados = bruto ? (JSON.parse(bruto) as Dados) : criarExemplo();
  } catch {
    dados = criarExemplo();
  }
  // grava sem notificar: carregar() roda durante a renderização
  localStorage.setItem(CHAVE, JSON.stringify(dados));
  return dados;
}

function salvar(novo: Dados) {
  dados = novo;
  localStorage.setItem(CHAVE, JSON.stringify(novo));
  ouvintes.forEach((o) => o());
}

function alterar(fn: (d: Dados) => Dados) {
  salvar(fn(carregar()));
}

function assinar(cb: () => void) {
  ouvintes.add(cb);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE) {
      dados = null;
      cb();
    }
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(cb);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

/** Retorna null no servidor e na primeira renderização (antes de ler o localStorage). */
export function useDados(): Dados | null {
  return useSyncExternalStore(assinar, carregar, () => null);
}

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
    round2(
      pedido.valorTotal - totalPago(d, pedidoId) - totalPendente(d, pedidoId),
    ),
  );
}

export function statusBoleto(b: Boleto): StatusBoleto | "vencido" {
  if (b.status === "aberto" && b.vencimento < hojeISO()) return "vencido";
  return b.status;
}

function round2(v: number) {
  return Math.round(v * 100) / 100;
}

// ---------- ações ----------

export interface NovoPedido {
  cliente: Cliente;
  armacao: string;
  lentes: string;
  receita: Receita;
  valorTotal: number;
  dataPedido: string;
  previsaoEntrega: string;
  observacoes: string;
}

export function criarPedido(input: NovoPedido): string {
  const id = uid();
  alterar((d) => ({
    ...d,
    proximoPedido: d.proximoPedido + 1,
    pedidos: [
      { ...input, id, numero: d.proximoPedido, status: "producao" },
      ...d.pedidos,
    ],
  }));
  return id;
}

function mudarPedido(id: string, patch: Partial<Pedido>) {
  alterar((d) => ({
    ...d,
    pedidos: d.pedidos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  }));
}

export function marcarPronto(id: string) {
  mudarPedido(id, { status: "pronto", dataPronto: hojeISO() });
}

export function voltarParaProducao(id: string) {
  mudarPedido(id, { status: "producao", dataPronto: undefined });
}

export function registrarRetirada(
  id: string,
  retiradoPor: string,
  dataRetirada: string,
) {
  mudarPedido(id, { status: "entregue", retiradoPor, dataRetirada });
}

export function cancelarPedido(id: string) {
  mudarPedido(id, { status: "cancelado" });
}

export interface NovoPagamento {
  pedidoId: string;
  valor: number;
  forma: Exclude<FormaPagamento, "boleto">;
  parcelas: number;
  data: string;
  observacao: string;
}

export function registrarPagamento(input: NovoPagamento): string {
  const id = uid();
  alterar((d) => ({
    ...d,
    pagamentos: [
      { ...input, id, valor: round2(input.valor), status: "pago" },
      ...d.pagamentos,
    ],
  }));
  return id;
}

export function cancelarPagamento(id: string) {
  alterar((d) => {
    const pg = d.pagamentos.find((p) => p.id === id);
    return {
      ...d,
      pagamentos: d.pagamentos.map((p) =>
        p.id === id ? { ...p, status: "cancelado" } : p,
      ),
      boletos: d.boletos.map((b) =>
        pg?.boletoId && b.id === pg.boletoId
          ? { ...b, status: "cancelado" }
          : b,
      ),
    };
  });
}

export interface NovosBoletos {
  pedidoId: string;
  valorTotal: number;
  parcelas: number;
  primeiroVencimento: string;
}

/** Gera um boleto por parcela (carnê) e um pagamento pendente para cada. */
export function gerarBoletos(input: NovosBoletos): string[] {
  const ids: string[] = [];
  alterar((d) => {
    const pedido = d.pedidos.find((p) => p.id === input.pedidoId);
    if (!pedido) throw new Error("Pedido não encontrado");
    const n = Math.max(1, Math.floor(input.parcelas));
    const centavos = Math.round(input.valorTotal * 100);
    const base = Math.floor(centavos / n);
    const resto = centavos - base * n;

    const boletos: Boleto[] = [];
    const pagamentos: Pagamento[] = [];
    let nn = d.proximoNossoNumero;

    for (let i = 0; i < n; i++) {
      const valor = (base + (i === 0 ? resto : 0)) / 100;
      const vencimento = somarMeses(input.primeiroVencimento, i);
      const nossoNumero = String(nn++).padStart(8, "0");
      const codigoBarras = gerarCodigoBarras({
        banco: empresa.banco,
        agencia: empresa.agencia,
        conta: empresa.conta,
        carteira: empresa.carteira,
        nossoNumero,
        valor,
        vencimento,
      });
      const boletoId = uid();
      const pagamentoId = uid();
      ids.push(boletoId);
      boletos.push({
        id: boletoId,
        pedidoId: pedido.id,
        pagamentoId,
        nossoNumero,
        parcela: i + 1,
        totalParcelas: n,
        valor,
        emissao: hojeISO(),
        vencimento,
        codigoBarras,
        linhaDigitavel: linhaDigitavel(codigoBarras),
        status: "aberto",
        sacado: pedido.cliente,
      });
      pagamentos.push({
        id: pagamentoId,
        pedidoId: pedido.id,
        valor,
        forma: "boleto",
        parcelas: 1,
        data: vencimento,
        status: "pendente",
        boletoId,
        observacao: n > 1 ? `Boleto parcela ${i + 1}/${n}` : "Boleto",
      });
    }

    return {
      ...d,
      proximoNossoNumero: nn,
      boletos: [...boletos, ...d.boletos],
      pagamentos: [...pagamentos, ...d.pagamentos],
    };
  });
  return ids;
}

export function baixarBoleto(id: string, dataPagamento: string) {
  alterar((d) => {
    const b = d.boletos.find((x) => x.id === id);
    return {
      ...d,
      boletos: d.boletos.map((x) =>
        x.id === id ? { ...x, status: "pago", dataPagamento } : x,
      ),
      pagamentos: d.pagamentos.map((p) =>
        b && p.id === b.pagamentoId
          ? { ...p, status: "pago", data: dataPagamento }
          : p,
      ),
    };
  });
}

export function cancelarBoleto(id: string) {
  alterar((d) => {
    const b = d.boletos.find((x) => x.id === id);
    return {
      ...d,
      boletos: d.boletos.map((x) =>
        x.id === id ? { ...x, status: "cancelado" } : x,
      ),
      pagamentos: d.pagamentos.map((p) =>
        b && p.id === b.pagamentoId ? { ...p, status: "cancelado" } : p,
      ),
    };
  });
}

export function apagarTudo() {
  salvar({ ...vazio });
}

export function restaurarExemplo() {
  dados = null;
  localStorage.removeItem(CHAVE);
  salvar(criarExemplo());
}

// ---------- dados de exemplo ----------

function receitaVazia(): Receita {
  const g = { esferico: "", cilindrico: "", eixo: "" };
  return { od: { ...g }, oe: { ...g }, adicao: "", dnp: "", medico: "" };
}

function criarExemplo(): Dados {
  const hoje = hojeISO();
  const p1: Pedido = {
    id: uid(),
    numero: 1,
    cliente: {
      nome: "Maria Souza",
      cpf: "123.456.789-09",
      telefone: "(11) 98888-7777",
      endereco: "Av. Brasil, 500 - São Paulo/SP",
    },
    armacao: "Ray-Ban RB5154 Clubmaster",
    lentes: "Multifocal antirreflexo 1.67",
    receita: {
      od: { esferico: "-2,00", cilindrico: "-0,75", eixo: "180" },
      oe: { esferico: "-1,75", cilindrico: "-0,50", eixo: "170" },
      adicao: "+2,00",
      dnp: "31/32",
      medico: "Dr. Carlos Lima",
    },
    valorTotal: 1890,
    dataPedido: somarDias(hoje, -10),
    previsaoEntrega: somarDias(hoje, -2),
    status: "pronto",
    dataPronto: somarDias(hoje, -1),
    observacoes: "",
  };
  const p2: Pedido = {
    id: uid(),
    numero: 2,
    cliente: {
      nome: "João Pereira",
      cpf: "987.654.321-00",
      telefone: "(11) 97777-6666",
    },
    armacao: "Armação acetato preta",
    lentes: "Visão simples filtro azul",
    receita: {
      ...receitaVazia(),
      od: { esferico: "-1,00", cilindrico: "", eixo: "" },
      oe: { esferico: "-1,25", cilindrico: "", eixo: "" },
      dnp: "32/32",
    },
    valorTotal: 650,
    dataPedido: somarDias(hoje, -3),
    previsaoEntrega: somarDias(hoje, 4),
    status: "producao",
    observacoes: "Cliente pediu estojo rígido.",
  };

  const base: Dados = {
    pedidos: [p2, p1],
    pagamentos: [
      {
        id: uid(),
        pedidoId: p1.id,
        valor: 890,
        forma: "pix",
        parcelas: 1,
        data: p1.dataPedido,
        status: "pago",
        observacao: "Entrada",
      },
      {
        id: uid(),
        pedidoId: p2.id,
        valor: 650,
        forma: "cartao_credito",
        parcelas: 3,
        data: p2.dataPedido,
        status: "pago",
        observacao: "",
      },
    ],
    boletos: [],
    proximoPedido: 3,
    proximoNossoNumero: 1,
  };
  dados = base;
  return base;
}

export { receitaVazia };
