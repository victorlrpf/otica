"use client";

import { useRouter } from "next/navigation";
import { FormPedido } from "@/components/FormPedido";
import { Titulo } from "@/components/ui";
import { criarPedido } from "@/lib/store";

export default function NovoPedido() {
  const router = useRouter();
  return (
    <>
      <Titulo sub="Cadastre o cliente, a receita e o valor">Novo pedido de óculos</Titulo>
      <FormPedido
        aoSalvar={async (input) => {
          const id = await criarPedido(input);
          router.push(`/pedidos/${id}`);
        }}
      />
    </>
  );
}
