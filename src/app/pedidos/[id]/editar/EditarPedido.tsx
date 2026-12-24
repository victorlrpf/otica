"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormPedido } from "@/components/FormPedido";
import { Carregando, Titulo, Vazio, classeBotao } from "@/components/ui";
import { brl, nomeStatusPedido } from "@/lib/format";
import { podeEditar } from "@/lib/pedidos";
import { editarPedido, totalCobrado, useDados } from "@/lib/store";

export function EditarPedido() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const d = useDados();
  if (!d) return <Carregando />;

  const p = d.pedidos.find((x) => x.id === id);
  if (!p) return <Vazio>Pedido não encontrado.</Vazio>;

  if (!podeEditar(p)) {
    return (
      <>
        <Titulo
          acoes={
            <Link href={`/pedidos/${p.id}`} className={classeBotao("secundario")}>
              Voltar ao pedido
            </Link>
          }
        >
          Pedido #{p.numero}
        </Titulo>
        <Vazio>Este pedido está como “{nomeStatusPedido[p.status]}” e não pode mais ser editado.</Vazio>
      </>
    );
  }

  const cobrado = totalCobrado(d, p.id);
  return (
    <>
      <Titulo
        sub={
          cobrado > 0
            ? `${p.cliente.nome} · já pago ou em boletos: ${brl(cobrado)}`
            : p.cliente.nome
        }
      >
        Editar pedido #{p.numero}
      </Titulo>
      <FormPedido
        key={p.id}
        inicial={p}
        totalMinimo={cobrado}
        aoSalvar={async (input) => {
          await editarPedido(p.id, input);
          router.replace(`/pedidos/${p.id}`);
        }}
      />
    </>
  );
}
