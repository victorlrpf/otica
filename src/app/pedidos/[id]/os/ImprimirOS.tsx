"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { TelaImpressao } from "@/components/Folha";
import { OrdemServico } from "@/components/OrdemServico";
import { Carregando, Vazio } from "@/components/ui";
import { useDados } from "@/lib/store";

export function ImprimirOS() {
  const { id } = useParams<{ id: string }>();
  const d = useDados();
  const [comObservacoes, setComObservacoes] = useState(true);
  if (!d) return <Carregando />;

  const p = d.pedidos.find((x) => x.id === id);
  if (!p) return <Vazio>Pedido não encontrado.</Vazio>;
  if (p.status === "cancelado") return <Vazio>Pedido cancelado não tem ordem de serviço.</Vazio>;

  return (
    <TelaImpressao
      titulo="Ordem de serviço"
      pedido={p}
      opcoes={
        p.observacoes && (
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" checked={comObservacoes} onChange={(e) => setComObservacoes(e.target.checked)} />
            Incluir observações
          </label>
        )
      }
    >
      <OrdemServico pedido={p} comObservacoes={comObservacoes} />
    </TelaImpressao>
  );
}
