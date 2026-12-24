import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { ImprimirOS } from "./ImprimirOS";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <ImprimirOS />
    </Suspense>
  );
}
