import type {
  FormaPagamento,
  Pagamento,
  StatusBoleto,
  StatusPagamento,
  StatusPedido,
} from "./types";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const brl = (v: number) => moeda.format(v || 0);

/** Converte "1.234,56" ou "1234.56" em número. */
export function paraNumero(v: string) {
  const s = v.trim();
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  return Number(s);
}

export const valorEmTexto = (v: number) => v.toFixed(2).replace(".", ",");

export function data(iso?: string) {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function hojeISO() {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function somarDias(iso: string, dias: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

export function somarMeses(iso: string, meses: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(a, m - 1 + meses + 1, 0)).getUTCDate();
  const dt = new Date(Date.UTC(a, m - 1 + meses, Math.min(d, ultimoDia)));
  return dt.toISOString().slice(0, 10);
}

export const nomeStatusPedido: Record<StatusPedido, string> = {
  producao: "Em produção",
  pronto: "Pronto p/ retirada",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const corStatusPedido: Record<StatusPedido, string> = {
  producao: "bg-amber-100 text-amber-800",
  pronto: "bg-sky-100 text-sky-800",
  entregue: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-zinc-200 text-zinc-600",
};

export const nomeForma: Record<FormaPagamento, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  boleto: "Boleto bancário",
};

/** Forma com as parcelas, quando houver: "Cartão de crédito 3x". */
export const descreverForma = (p: Pick<Pagamento, "forma" | "parcelas">) =>
  p.parcelas > 1 ? `${nomeForma[p.forma]} ${p.parcelas}x` : nomeForma[p.forma];

export const nomeStatusPagamento: Record<StatusPagamento, string> = {
  pago: "Pago",
  pendente: "Pendente",
  cancelado: "Cancelado",
};

export const corStatusPagamento: Record<StatusPagamento, string> = {
  pago: "bg-emerald-100 text-emerald-800",
  pendente: "bg-amber-100 text-amber-800",
  cancelado: "bg-zinc-200 text-zinc-600",
};

export const nomeStatusBoleto: Record<StatusBoleto | "vencido", string> = {
  aberto: "Em aberto",
  vencido: "Vencido",
  pago: "Pago",
  cancelado: "Cancelado",
};

export const corStatusBoleto: Record<StatusBoleto | "vencido", string> = {
  aberto: "bg-sky-100 text-sky-800",
  vencido: "bg-red-100 text-red-800",
  pago: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-zinc-200 text-zinc-600",
};

export function mascaraCPF(v: string) {
  return v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function mascaraTelefone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10)
    return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}
