import { Suspense } from "react";
import { Carregando } from "@/components/ui";
import { Retirada } from "./Retirada";

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Retirada />
    </Suspense>
  );
}
