import type { ComponentProps, ReactNode } from "react";

export function Titulo({
  children,
  acoes,
  sub,
}: {
  children: ReactNode;
  acoes?: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
        {sub && <p className="mt-1 text-sm text-zinc-500">{sub}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}

export function Cartao({
  children,
  className = "",
  titulo,
}: {
  children: ReactNode;
  className?: string;
  titulo?: ReactNode;
}) {
  return (
    <section
      className={`rounded-xl border border-zinc-200 bg-white p-5 shadow-sm ${className}`}
    >
      {titulo && (
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {titulo}
        </h2>
      )}
      {children}
    </section>
  );
}

export function Selo({ children, cor }: { children: ReactNode; cor: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${cor}`}
    >
      {children}
    </span>
  );
}

const variantes = {
  primario: "bg-indigo-600 text-white hover:bg-indigo-700",
  secundario:
    "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50",
  perigo: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  sucesso: "bg-emerald-600 text-white hover:bg-emerald-700",
};

export function classeBotao(
  variante: keyof typeof variantes = "primario",
  pequeno = false,
) {
  return `inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    pequeno ? "px-2.5 py-1 text-xs" : "px-4 py-2 text-sm"
  } ${variantes[variante]}`;
}

export function Botao({
  variante = "primario",
  pequeno = false,
  className = "",
  ...props
}: ComponentProps<"button"> & {
  variante?: keyof typeof variantes;
  pequeno?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`${classeBotao(variante, pequeno)} ${className}`}
    />
  );
}

export function Campo({
  rotulo,
  children,
  className = "",
}: {
  rotulo: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="font-medium text-zinc-700">{rotulo}</span>
      {children}
    </label>
  );
}

export const classeInput =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${classeInput} ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return (
    <select {...props} className={`${classeInput} ${props.className ?? ""}`} />
  );
}

export function Carregando() {
  return <p className="py-10 text-center text-sm text-zinc-500">Carregando…</p>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-zinc-300 py-10 text-center text-sm text-zinc-500">
      {children}
    </p>
  );
}

export function Tabela({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium [&_th]:text-zinc-500 [&_thead]:border-b [&_thead]:border-zinc-200 [&_thead]:bg-zinc-50 [&_tbody_tr]:border-b [&_tbody_tr]:border-zinc-100 [&_tbody_tr:last-child]:border-0">
        {children}
      </table>
    </div>
  );
}
