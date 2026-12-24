import type { Pedido, StatusPedido } from "./types";

/** Minúsculas e sem acentos, para comparar textos na busca. */
export function normalizar(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/** Busca por nome (sem diferenciar acentos), CPF (com ou sem pontuação) ou número do pedido. */
export function pedidoCombina(p: Pick<Pedido, "numero" | "cliente">, busca: string) {
  const termo = normalizar(busca);
  if (!termo) return true;
  if (normalizar(p.cliente.nome).includes(termo)) return true;
  if (String(p.numero) === termo.replace(/^#/, "")) return true;
  // só trata como CPF quando o termo tem apenas dígitos e pontuação
  const digitos = /^[\d.\-\s]+$/.test(termo) ? termo.replace(/\D/g, "") : "";
  return digitos !== "" && p.cliente.cpf.replace(/\D/g, "").includes(digitos);
}

/** Em produção com a previsão vencida. Sem previsão informada, não há atraso. */
export function pedidoAtrasado(p: Pick<Pedido, "status" | "previsaoEntrega">, hoje: string) {
  return p.status === "producao" && p.previsaoEntrega !== "" && p.previsaoEntrega < hoje;
}

/** Depois de entregue ou cancelado, o pedido fica como histórico. */
export const STATUS_EDITAVEIS: StatusPedido[] = ["producao", "pronto"];

export const podeEditar = (p: Pick<Pedido, "status">) => STATUS_EDITAVEIS.includes(p.status);
