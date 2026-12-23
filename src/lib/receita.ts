import type { Grau, Receita } from "./types";

/**
 * Regras de cada campo da receita:
 * - esférico: −30,00 a +30,00, em passos de 0,25
 * - cilíndrico: −10,00 a +10,00, em passos de 0,25
 * - eixo: número inteiro de 0 a 180 (obrigatório quando há cilíndrico)
 * - adição: +0,25 a +4,00, em passos de 0,25 (só positivo)
 * - DNP: em mm, "31/32" (um valor por olho, 20 a 40) ou "63" (total, 45 a 80)
 */
export type CampoGrau = keyof Grau;

const LIMITE = { esferico: 30, cilindrico: 10 } as const;

// ---------- filtros de digitação (só deixam entrar o tipo certo) ----------

/** Dioptria com sinal: "+", "−", dígitos e até 2 casas depois da vírgula. */
export function filtrarDioptria(v: string) {
  const s = v.replace(/[−–]/g, "-").replace(/\./g, ",");
  const sinal = /^\s*[+-]/.test(s) ? s.trim()[0] : "";
  const [int = "", ...resto] = s.replace(/[^\d,]/g, "").split(",");
  const dec = resto.join("").slice(0, 2);
  return sinal + int.slice(0, 2) + (resto.length ? "," + dec : "");
}

/** Adição: igual à dioptria, mas sem sinal de menos. */
export function filtrarAdicao(v: string) {
  return filtrarDioptria(v).replace(/^-/, "");
}

/** Eixo: só números inteiros de 0 a 180. */
export function filtrarEixo(v: string) {
  let s = v.replace(/\D/g, "").slice(0, 3);
  while (Number(s) > 180) s = s.slice(0, -1);
  return s;
}

/** DNP: dígitos, vírgula e uma barra ("31/32" ou "31,5/32"). */
export function filtrarDnp(v: string) {
  const s = v.replace(/\./g, ",").replace(/[^\d,/]/g, "");
  const [a = "", ...b] = s.split("/");
  const parte = (x: string) => {
    const [i = "", ...d] = x.split(",");
    return i.slice(0, 2) + (d.length ? "," + d.join("").slice(0, 1) : "");
  };
  return parte(a) + (b.length ? "/" + parte(b.join("")) : "");
}

// ---------- formatação ao sair do campo ----------

function numero(v: string) {
  return Number(v.replace(",", "."));
}

/** "1,5" → "+1,50"; "-2" → "−2,00"; "0" → "0,00". Mantém o texto se não for número. */
export function formatarDioptria(v: string) {
  if (!/\d/.test(v)) return ""; // vazio ou só o sinal
  const n = numero(v);
  if (Number.isNaN(n)) return v;
  const abs = Math.abs(n).toFixed(2).replace(".", ",");
  if (n === 0) return "0,00";
  return (n > 0 ? "+" : "-") + abs;
}

// ---------- validação ao salvar ----------

function validarDioptria(v: string, rotulo: string, limite: number, soPositivo = false) {
  if (!v) return "";
  const n = numero(v);
  if (Number.isNaN(n)) return `${rotulo}: valor inválido.`;
  if (soPositivo && n <= 0) return `${rotulo}: deve ser maior que zero.`;
  if (Math.abs(n) > limite)
    return soPositivo
      ? `${rotulo}: deve ficar entre +0,25 e +${limite},00.`
      : `${rotulo}: deve ficar entre −${limite},00 e +${limite},00.`;
  if (Math.round(n * 100) % 25 !== 0) return `${rotulo}: use passos de 0,25 (ex.: 1,25 · 1,50 · 1,75).`;
  return "";
}

export function validarReceita(r: Receita): string {
  for (const olho of ["od", "oe"] as const) {
    const g = r[olho];
    const nome = olho.toUpperCase();
    const erro =
      validarDioptria(g.esferico, `Esférico ${nome}`, LIMITE.esferico) ||
      validarDioptria(g.cilindrico, `Cilíndrico ${nome}`, LIMITE.cilindrico);
    if (erro) return erro;
    if (g.eixo && Number(g.eixo) > 180) return `Eixo ${nome}: deve ficar entre 0 e 180.`;
    if (g.cilindrico && numero(g.cilindrico) !== 0 && !g.eixo)
      return `Eixo ${nome}: obrigatório quando há cilíndrico.`;
  }
  const erroAdicao = validarDioptria(r.adicao, "Adição", 4, true);
  if (erroAdicao) return erroAdicao;
  if (r.dnp) {
    const partes = r.dnp.split("/");
    const valores = partes.map(numero);
    if (partes.some((p) => !p) || valores.some(Number.isNaN)) return "DNP: use o formato 31/32 ou 63.";
    if (partes.length === 2 && valores.some((v) => v < 20 || v > 40))
      return "DNP: cada olho deve ficar entre 20 e 40 mm.";
    if (partes.length === 1 && (valores[0] < 45 || valores[0] > 80))
      return "DNP: o total deve ficar entre 45 e 80 mm (ou informe por olho: 31/32).";
  }
  return "";
}
