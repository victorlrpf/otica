// Geração de código de barras e linha digitável no padrão FEBRABAN
// (boleto bancário de cobrança, 44 posições).

function soDigitos(s: string) {
  return s.replace(/\D/g, "");
}

/** Módulo 10: pesos 2,1 da direita para a esquerda. */
export function modulo10(numero: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    let p = Number(numero[i]) * peso;
    if (p > 9) p = Math.floor(p / 10) + (p % 10);
    soma += p;
    peso = peso === 2 ? 1 : 2;
  }
  return (10 - (soma % 10)) % 10;
}

/** Módulo 11 (pesos 2..9) usado no DV geral do código de barras. */
export function modulo11Barras(numero: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    soma += Number(numero[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const dv = 11 - (soma % 11);
  return dv === 0 || dv === 10 || dv === 11 ? 1 : dv;
}

/**
 * Fator de vencimento: dias desde 07/10/1997. Em 22/02/2025 o fator
 * chegou a 10000 e reiniciou em 1000 (regra FEBRABAN).
 */
export function fatorVencimento(vencimentoISO: string): string {
  const base = Date.UTC(1997, 9, 7);
  const [a, m, d] = vencimentoISO.split("-").map(Number);
  const dias = Math.round((Date.UTC(a, m - 1, d) - base) / 86_400_000);
  const fator = dias < 1000 ? dias : ((dias - 1000) % 9000) + 1000;
  return String(fator).padStart(4, "0");
}

export interface DadosBoleto {
  banco: string; // 3 dígitos
  agencia: string; // 4
  conta: string; // 5
  carteira: string; // 3
  nossoNumero: string; // até 8
  valor: number;
  vencimento: string; // yyyy-mm-dd
}

/** Campo livre (25 posições) no layout de carteira/nosso número/agência/conta. */
export function campoLivre(d: DadosBoleto): string {
  const carteira = soDigitos(d.carteira).padStart(3, "0").slice(-3);
  const nn = soDigitos(d.nossoNumero).padStart(8, "0").slice(-8);
  const ag = soDigitos(d.agencia).padStart(4, "0").slice(-4);
  const cc = soDigitos(d.conta).padStart(5, "0").slice(-5);
  const dacNN = modulo10(ag + cc + carteira + nn);
  const dacConta = modulo10(ag + cc);
  return carteira + nn + dacNN + ag + cc + dacConta + "000";
}

export function gerarCodigoBarras(d: DadosBoleto): string {
  const banco = soDigitos(d.banco).padStart(3, "0").slice(-3);
  const moeda = "9";
  const fator = fatorVencimento(d.vencimento);
  const valor = String(Math.round(d.valor * 100)).padStart(10, "0");
  if (valor.length > 10) throw new Error("Valor acima do limite do boleto");
  const livre = campoLivre(d);
  const semDV = banco + moeda + fator + valor + livre;
  const dv = modulo11Barras(semDV);
  return banco + moeda + dv + fator + valor + livre;
}

export function linhaDigitavel(codigoBarras: string): string {
  const cb = soDigitos(codigoBarras);
  if (cb.length !== 44) throw new Error("Código de barras deve ter 44 dígitos");
  const bancoMoeda = cb.slice(0, 4);
  const dv = cb[4];
  const fatorValor = cb.slice(5, 19);
  const livre = cb.slice(19);

  const c1 = bancoMoeda + livre.slice(0, 5);
  const c2 = livre.slice(5, 15);
  const c3 = livre.slice(15, 25);
  const campo1 = c1 + modulo10(c1);
  const campo2 = c2 + modulo10(c2);
  const campo3 = c3 + modulo10(c3);

  return (
    `${campo1.slice(0, 5)}.${campo1.slice(5)} ` +
    `${campo2.slice(0, 5)}.${campo2.slice(5)} ` +
    `${campo3.slice(0, 5)}.${campo3.slice(5)} ` +
    `${dv} ${fatorValor}`
  );
}

// Padrões do Intercalado 2 de 5 (1 = barra larga).
const ITF: Record<string, string> = {
  "0": "00110",
  "1": "10001",
  "2": "01001",
  "3": "11000",
  "4": "00101",
  "5": "10100",
  "6": "01100",
  "7": "00011",
  "8": "10010",
  "9": "01010",
};

/**
 * Converte o código em uma lista de larguras alternando barra/espaço,
 * começando por barra. Estreita = 1, larga = 3.
 */
export function larguraBarrasITF(codigo: string): number[] {
  const cb = soDigitos(codigo);
  if (cb.length % 2 !== 0) throw new Error("ITF exige número par de dígitos");
  const N = 1;
  const W = 3;
  const larguras = [N, N, N, N]; // início
  for (let i = 0; i < cb.length; i += 2) {
    const barras = ITF[cb[i]];
    const espacos = ITF[cb[i + 1]];
    for (let j = 0; j < 5; j++) {
      larguras.push(barras[j] === "1" ? W : N);
      larguras.push(espacos[j] === "1" ? W : N);
    }
  }
  larguras.push(W, N, N); // fim
  return larguras;
}
