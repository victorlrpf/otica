import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { VerBoleto } from "./VerBoleto";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <VerBoleto />
    </Suspense>
  );
}
