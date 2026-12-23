import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { Carne } from "./Carne";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Carne />
    </Suspense>
  );
}
