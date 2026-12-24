import { classeBotao } from "@/components/ui";
import type { Pedido } from "@/lib/types";
import { linkAvisoPronto } from "@/lib/whatsapp";

/** Abre o WhatsApp com o aviso de óculos prontos. Não aparece sem telefone completo. */
export function AvisarWhatsApp({ pedido, pequeno }: { pedido: Pedido; pequeno?: boolean }) {
  const link = linkAvisoPronto(pedido);
  if (!link) return null;
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Avisar ${pedido.cliente.nome} pelo WhatsApp`}
      className={classeBotao("secundario", pequeno)}
    >
      {pequeno ? "WhatsApp" : "Avisar no WhatsApp"}
    </a>
  );
}
