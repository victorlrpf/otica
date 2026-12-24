import { describe, expect, it } from "vitest";
import { fatorVencimento, gerarCodigoBarras, linhaDigitavel } from "./boleto";
import { mascaraCPF, paraNumero, somarMeses } from "./format";

describe("boleto", () => {
  it("confere com um boleto de exemplo do Itaú", () => {
    const codigo = gerarCodigoBarras({
      banco: "341",
      agencia: "0057",
      conta: "12345",
      carteira: "110",
      nossoNumero: "12345678",
      valor: 123.45,
      vencimento: "2002-05-01",
    });
    expect(codigo).toBe("34196166700000123451101234567880057123457000");
    expect(linhaDigitavel(codigo)).toBe("34191.10121 34567.880058 71234.570001 6 16670000012345");
  });

  it("reinicia o fator de vencimento em 22/02/2025", () => {
    expect(fatorVencimento("2025-02-21")).toBe("9999");
    expect(fatorVencimento("2025-02-22")).toBe("1000");
  });

  it("recusa código de barras incompleto", () => {
    expect(() => linhaDigitavel("123")).toThrow("44 dígitos");
  });
});

describe("format", () => {
  it("parcelas mensais respeitam o último dia do mês", () => {
    expect(somarMeses("2026-12-31", 2)).toBe("2027-02-28");
    expect(somarMeses("2026-12-15", 1)).toBe("2027-01-15");
  });

  it("lê valores no formato brasileiro", () => {
    expect(paraNumero("1.234,56")).toBe(1234.56);
    expect(paraNumero("1234.56")).toBe(1234.56);
  });

  it("aplica a máscara de CPF", () => {
    expect(mascaraCPF("12345678909")).toBe("123.456.789-09");
  });
});
