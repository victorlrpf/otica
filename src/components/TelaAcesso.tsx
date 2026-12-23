import type { ReactNode } from "react";

export function TelaAcesso({ titulo, sub, children }: { titulo: string; sub?: string; children: ReactNode }) {
  return (
    <div className="mx-auto mt-10 w-full max-w-sm">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-600 text-white">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="6.5" cy="14" r="3.5" />
            <circle cx="17.5" cy="14" r="3.5" />
            <path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6" />
          </svg>
        </span>
        <div>
          <h1 className="text-xl font-semibold">{titulo}</h1>
          {sub && <p className="mt-1 text-sm text-zinc-500">{sub}</p>}
        </div>
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">{children}</div>
    </div>
  );
}
