"use client";

import { useParams } from "next/navigation";
import { TelaImpressao } from "@/components/Folha";
import { Recibo } from "@/components/Recibo";
import { Carregando, Vazio } from "@/components/ui";
import { totalPago, useDados } from "@/lib/store";

export function ImprimirRecibo() {
  const { id } = useParams<{ id: string }>();
  const d = useDados();
  if (!d) return <Carregando />;

  const p = d.pedidos.find((x) => x.id === id);
  if (!p) return <Vazio>Pedido não encontrado.</Vazio>;

  return (
    <TelaImpressao titulo={totalPago(d, p.id) > 0 ? "Recibo" : "Comprovante de pedido"} pedido={p}>
      <Recibo d={d} pedido={p} />
    </TelaImpressao>
  );
}
