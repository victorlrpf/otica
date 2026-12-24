const ATE_19 = [
  "", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez",
  "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = [
  "", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos",
  "seiscentos", "setecentos", "oitocentos", "novecentos",
];

/** 1 a 999 */
function ate999(n: number): string {
  if (n === 100) return "cem";
  const resto = n % 100;
  const partes = [CENTENAS[Math.floor(n / 100)]];
  if (resto < 20) partes.push(ATE_19[resto]);
  else partes.push(DEZENAS[Math.floor(resto / 10)], ATE_19[resto % 10]);
  return partes.filter(Boolean).join(" e ");
}

function inteiro(n: number): string {
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor(n / 1000) % 1000;
  const unidades = n % 1000;
  const grupos: { valor: number; texto: string }[] = [];
  if (milhoes) grupos.push({ valor: milhoes, texto: `${ate999(milhoes)} ${milhoes === 1 ? "milhão" : "milhões"}` });
  if (milhares) grupos.push({ valor: milhares, texto: milhares === 1 ? "mil" : `${ate999(milhares)} mil` });
  if (unidades) grupos.push({ valor: unidades, texto: ate999(unidades) });
  return grupos.reduce((texto, g, i) => {
    if (i === 0) return g.texto;
    // "mil e cem", "mil e vinte", mas "mil duzentos e trinta"
    const ligaComE = i === grupos.length - 1 && (g.valor < 100 || g.valor % 100 === 0);
    return `${texto}${ligaComE ? " e " : " "}${g.texto}`;
  }, "");
}

/** Valor em reais por extenso, para recibos: 347.5 → "trezentos e quarenta e sete reais e cinquenta centavos". */
export function valorPorExtenso(valor: number): string {
  const total = Math.round(valor * 100);
  if (!(total >= 0 && total < 100_000_000_000)) throw new RangeError("valor fora do limite para escrever por extenso");
  const reais = Math.floor(total / 100);
  const centavos = total % 100;
  const partes: string[] = [];
  if (reais) {
    const nome = reais === 1 ? "real" : reais % 1_000_000 === 0 ? "de reais" : "reais";
    partes.push(`${inteiro(reais)} ${nome}`);
  }
  if (centavos) partes.push(`${ate999(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`);
  return partes.join(" e ") || "zero real";
}
