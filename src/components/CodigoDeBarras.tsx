import { larguraBarrasITF } from "@/lib/boleto";

/** Código de barras Intercalado 2 de 5 renderizado em SVG. */
export function CodigoDeBarras({
  codigo,
  altura = 50,
}: {
  codigo: string;
  altura?: number;
}) {
  const larguras = larguraBarrasITF(codigo);
  const total = larguras.reduce((s, w) => s + w, 0);
  const posicoes = larguras.reduce<number[]>(
    (acc, w, i) => [...acc, i === 0 ? 0 : acc[i - 1] + larguras[i - 1]],
    [],
  );
  const barras = larguras.map((w, i) =>
    i % 2 === 0 ? (
      <rect key={i} x={posicoes[i]} y={0} width={w} height={altura} />
    ) : null,
  );
  return (
    <svg
      viewBox={`0 0 ${total} ${altura}`}
      width={total * 1.1}
      height={altura}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Código de barras ${codigo}`}
      className="max-w-full fill-black"
    >
      {barras}
    </svg>
  );
}
