import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { EditarPedido } from "./EditarPedido";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <EditarPedido />
    </Suspense>
  );
}
