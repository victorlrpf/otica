import { describe, expect, it } from "vitest";
import { pedidoAtrasado, pedidoCombina } from "./pedidos";

const pedido = {
  numero: 42,
  cliente: { nome: "José da Conceição", cpf: "123.456.789-09", telefone: "" },
};

describe("pedidoCombina", () => {
  it.each([
    ["vazio traz todos", "  "],
    ["nome sem acento", "jose da conceicao"],
    ["nome com acento e maiúsculas", "CONCEIÇÃO"],
    ["CPF só com números", "12345678909"],
    ["CPF com pontuação", "123.456.789-09"],
    ["parte do CPF", "45678"],
    ["número do pedido", "42"],
    ["número com #", "#42"],
  ])("encontra: %s", (_, busca) => {
    expect(pedidoCombina(pedido, busca)).toBe(true);
  });

  it.each([
    ["outro nome", "maria"],
    ["outro CPF", "99999999999"],
    ["parte do número do pedido", "#4"],
    ["texto misturado com dígitos do CPF", "rua 123"],
    ["só pontuação", "-"],
  ])("não encontra: %s", (_, busca) => {
    expect(pedidoCombina(pedido, busca)).toBe(false);
  });

  it("não confunde cliente sem CPF", () => {
    const semCpf = { ...pedido, cliente: { ...pedido.cliente, cpf: "" } };
    expect(pedidoCombina(semCpf, "123")).toBe(false);
  });
});

describe("pedidoAtrasado", () => {
  const hoje = "2026-12-24";

  it("sem previsão não está atrasado", () => {
    expect(pedidoAtrasado({ status: "producao", previsaoEntrega: "" }, hoje)).toBe(false);
  });

  it("só atrasa depois do dia previsto", () => {
    expect(pedidoAtrasado({ status: "producao", previsaoEntrega: "2026-12-23" }, hoje)).toBe(true);
    expect(pedidoAtrasado({ status: "producao", previsaoEntrega: hoje }, hoje)).toBe(false);
  });

  it.each(["pronto", "entregue", "cancelado"] as const)("%s nunca está atrasado", (status) => {
    expect(pedidoAtrasado({ status, previsaoEntrega: "2026-01-01" }, hoje)).toBe(false);
  });
});
