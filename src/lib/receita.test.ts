import { describe, expect, it } from "vitest";
import { filtrarAdicao, filtrarDioptria, filtrarDnp, filtrarEixo, formatarDioptria, validarReceita } from "./receita";
import type { Grau, Receita } from "./types";

const receita = (od: Partial<Grau> = {}, resto: Partial<Receita> = {}): Receita => ({
  od: { esferico: "", cilindrico: "", eixo: "", ...od },
  oe: { esferico: "", cilindrico: "", eixo: "" },
  adicao: "",
  dnp: "",
  medico: "",
  ...resto,
});

describe("filtros de digitação", () => {
  it("deixam entrar só o tipo certo", () => {
    expect(filtrarDioptria("-1.505a")).toBe("-1,50");
    expect(filtrarAdicao("-2,00")).toBe("2,00");
    expect(filtrarEixo("181")).toBe("18");
    expect(filtrarEixo("180")).toBe("180");
    expect(filtrarDnp("31.5/32x")).toBe("31,5/32");
  });
});

describe("formatarDioptria", () => {
  it.each([
    ["1,5", "+1,50"],
    ["-2", "-2,00"],
    ["0", "0,00"],
    ["-", ""],
  ])("%s vira %s", (entrada, saida) => {
    expect(formatarDioptria(entrada)).toBe(saida);
  });
});

describe("validarReceita", () => {
  it("aceita receita vazia e receita completa", () => {
    expect(validarReceita(receita())).toBe("");
    expect(
      validarReceita(
        receita({ esferico: "-2,25", cilindrico: "-0,75", eixo: "90" }, { adicao: "+2,00", dnp: "31/32" }),
      ),
    ).toBe("");
  });

  it.each([
    ["passo diferente de 0,25", receita({ esferico: "+1,30" }), "passos de 0,25"],
    ["esférico fora da faixa", receita({ esferico: "+30,25" }), "Esférico OD"],
    ["cilíndrico sem eixo", receita({ cilindrico: "-1,00" }), "Eixo OD"],
    ["adição alta", receita({}, { adicao: "+4,25" }), "Adição"],
    ["DNP por olho fora da faixa", receita({}, { dnp: "31/50" }), "DNP"],
    ["DNP incompleta", receita({}, { dnp: "31/" }), "DNP"],
  ])("recusa %s", (_, r, mensagem) => {
    expect(validarReceita(r)).toContain(mensagem);
  });
});
