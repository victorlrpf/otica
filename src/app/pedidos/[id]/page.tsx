import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { DetalhePedido } from "./DetalhePedido";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <DetalhePedido />
    </Suspense>
  );
}
