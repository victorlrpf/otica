"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";

/** As telas leem o localStorage e a data de hoje: renderiza só no navegador. */
export function SomenteNavegador({ children }: { children: ReactNode }) {
  use(browser("Os dados da ótica ficam no localStorage do navegador."));
  return children;
}
