import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { ImprimirRecibo } from "./ImprimirRecibo";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <ImprimirRecibo />
    </Suspense>
  );
}
