import { empresa } from "./config";
import type { Pedido } from "./types";

/**
 * Link que abre a conversa com o cliente e a mensagem de "óculos prontos" já escrita
 * (quem envia é o atendente). Devolve null se o telefone não tiver DDD + número.
 */
export function linkAvisoPronto(p: Pick<Pedido, "numero" | "cliente">): string | null {
  const telefone = p.cliente.telefone.replace(/\D/g, "");
  if (telefone.length !== 10 && telefone.length !== 11) return null;
  const primeiroNome = p.cliente.nome.trim().split(/\s+/)[0];
  const mensagem =
    `Olá, ${primeiroNome}! Aqui é da ${empresa.nome}. ` +
    `Seus óculos (pedido nº ${p.numero}) estão prontos para retirada. Esperamos você!`;
  return `https://wa.me/55${telefone}?text=${encodeURIComponent(mensagem)}`;
}
