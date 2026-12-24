import { describe, expect, it } from "vitest";
import { valorPorExtenso } from "./extenso";

describe("valorPorExtenso", () => {
  it.each([
    [0, "zero real"],
    [0.01, "um centavo"],
    [0.5, "cinquenta centavos"],
    [1, "um real"],
    [1.01, "um real e um centavo"],
    [2, "dois reais"],
    [14, "quatorze reais"],
    [19.99, "dezenove reais e noventa e nove centavos"],
    [20, "vinte reais"],
    [21, "vinte e um reais"],
    [100, "cem reais"],
    [101, "cento e um reais"],
    [347, "trezentos e quarenta e sete reais"],
    [984.4, "novecentos e oitenta e quatro reais e quarenta centavos"],
    [1000, "mil reais"],
    [1001, "mil e um reais"],
    [1100, "mil e cem reais"],
    [1179, "mil cento e setenta e nove reais"],
    [1290, "mil duzentos e noventa reais"],
    [2000, "dois mil reais"],
    [2500, "dois mil e quinhentos reais"],
    [21_345.67, "vinte e um mil trezentos e quarenta e cinco reais e sessenta e sete centavos"],
    [100_000, "cem mil reais"],
    [1_000_000, "um milhão de reais"],
    [2_000_000.5, "dois milhões de reais e cinquenta centavos"],
    [1_200_000, "um milhão e duzentos mil reais"],
    [1_000_001, "um milhão e um reais"],
  ])("%d = %s", (valor, texto) => {
    expect(valorPorExtenso(valor)).toBe(texto);
  });

  it("arredonda em centavos sem erro de ponto flutuante", () => {
    expect(valorPorExtenso(0.1 + 0.2)).toBe("trinta centavos");
    expect(valorPorExtenso(99.999)).toBe("cem reais");
  });

  it("nunca deixa espaço sobrando nem palavra vazia de 1 a 9.999", () => {
    for (let n = 1; n < 10_000; n++) {
      expect(valorPorExtenso(n)).toMatch(/^[a-zçãáêéíõúü]+( [a-zçãáêéíõúü]+)* (real|reais)$/);
    }
  });

  it("não repete texto: cada valor de 1 a 9.999 é escrito de um jeito", () => {
    expect(new Set(Array.from({ length: 9999 }, (_, i) => valorPorExtenso(i + 1))).size).toBe(9999);
  });

  it.each([-1, Number.NaN, 1_000_000_000])("recusa %d", (valor) => {
    expect(() => valorPorExtenso(valor)).toThrow(RangeError);
  });
});
