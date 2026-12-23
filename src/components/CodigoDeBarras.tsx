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
  let x = 0;
  const barras = larguras.map((w, i) => {
    const rect =
      i % 2 === 0 ? <rect key={i} x={x} y={0} width={w} height={altura} /> : null;
    x += w;
    return rect;
  });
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
