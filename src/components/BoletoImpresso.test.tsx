// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { gerarCodigoBarras, linhaDigitavel } from "@/lib/boleto";
import { BoletoImpresso } from "./BoletoImpresso";

afterEach(cleanup);

it("mostra a faixa de demonstração no recibo e na ficha de compensação", () => {
  const vencimento = "2027-01-10";
  const codigoBarras = gerarCodigoBarras({
    banco: "341",
    agencia: "1234",
    conta: "12345",
    carteira: "109",
    nossoNumero: "1",
    valor: 200,
    vencimento,
  });
  render(
    <BoletoImpresso
      boleto={{
        id: "b1",
        pedidoId: "p1",
        nossoNumero: "00000001",
        parcela: 1,
        totalParcelas: 1,
        valor: 200,
        emissao: "2026-12-24",
        vencimento,
        codigoBarras,
        linhaDigitavel: linhaDigitavel(codigoBarras),
        status: "aberto",
        sacado: { nome: "Ana", cpf: "", telefone: "" },
      }}
    />,
  );

  const faixas = screen.getAllByText("Demonstração – não pagar");
  expect(faixas).toHaveLength(2);
  faixas.forEach((f) => expect(f.className).not.toContain("print:hidden"));
});
