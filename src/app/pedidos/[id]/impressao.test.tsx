// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Boleto, Dados, Pagamento, Pedido } from "@/lib/types";

const m = vi.hoisted(() => ({ dados: null as unknown, id: "p1" }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: m.id }), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/store", async (original) => ({
  ...(await original<typeof import("@/lib/store")>()),
  useDados: () => m.dados,
}));

import { DetalhePedido } from "./DetalhePedido";
import { ImprimirOS } from "./os/ImprimirOS";
import { ImprimirRecibo } from "./recibo/ImprimirRecibo";

const pedidoBase: Pedido = {
  id: "p1",
  numero: 14,
  cliente: { nome: "Cláudia Martins", cpf: "000.000.011-00", telefone: "(19) 90000-0011", endereco: "Rua do Mercado, 512" },
  armacao: "Colcci C6103 nude",
  valorArmacao: 450,
  lentes: "Visão simples 1.61",
  valorLentes: 380,
  descontoPercentual: 10,
  desconto: 83,
  valorTotal: 747,
  receita: {
    od: { esferico: "+2,50", cilindrico: "-1,00", eixo: "75" },
    oe: { esferico: "+2,75", cilindrico: "", eixo: "" },
    adicao: "+1,50",
    dnp: "31/32",
    medico: "Dra. Paula Exemplo",
  },
  dataPedido: "2026-12-15",
  previsaoEntrega: "2026-12-23",
  status: "pronto",
  observacoes: "Cuidado com a haste",
};
const pagamento = (id: string, valor: number, extra: Partial<Pagamento> = {}): Pagamento => ({
  id,
  pedidoId: "p1",
  valor,
  forma: "pix",
  parcelas: 1,
  data: "2026-12-15",
  status: "pago",
  observacao: "",
  ...extra,
});
const boleto = (parcela: number, vencimento: string, extra: Partial<Boleto> = {}) =>
  ({ id: `b${parcela}`, pedidoId: "p1", parcela, totalParcelas: 3, valor: 100, vencimento, status: "aberto", ...extra }) as Boleto;

function montar(pedido: Partial<Pedido> = {}, pagamentos: Pagamento[] = [], boletos: Boleto[] = []) {
  m.dados = { pedidos: [{ ...pedidoBase, ...pedido }], pagamentos, boletos } satisfies Dados;
}
const folha = () => screen.getByRole("article");
const texto = () => folha().textContent!.replace(/\s/g, " ");

beforeEach(() => {
  m.id = "p1";
  vi.stubGlobal("print", vi.fn());
});
afterEach(cleanup);

describe("ordem de serviço", () => {
  it("leva tudo o que o laboratório precisa", () => {
    montar();
    render(<ImprimirOS />);
    for (const t of ["Pedido nº 14", "Cláudia Martins", "23/12/2026", "Colcci C6103 nude", "Visão simples 1.61", "+1,50", "31/32", "Dra. Paula Exemplo", "Cuidado com a haste"]) {
      expect(texto()).toContain(t);
    }
  });

  it("não troca os olhos e marca com traço o que está vazio", () => {
    montar();
    render(<ImprimirOS />);
    const linha = (nome: string) =>
      within(within(folha()).getByRole("rowheader", { name: nome }).closest("tr")!).getAllByRole("cell").map((c) => c.textContent);
    expect(linha("OD (direito)")).toEqual(["+2,50", "-1,00", "75°"]);
    expect(linha("OE (esquerdo)")).toEqual(["+2,75", "—", "—"]);
  });

  it("não leva valores nem dados pessoais do cliente", () => {
    montar({}, [pagamento("g1", 400)]);
    render(<ImprimirOS />);
    expect(texto()).not.toContain("R$");
    for (const t of ["000.000.011-00", "90000-0011", "Rua do Mercado"]) expect(texto()).not.toContain(t);
  });

  it("dá para deixar as observações de fora", () => {
    montar();
    render(<ImprimirOS />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Incluir observações" }));
    expect(texto()).not.toContain("Cuidado com a haste");
    expect(texto()).not.toContain("Observações");
  });

  it("sem observações, não oferece a opção", () => {
    montar({ observacoes: "" });
    render(<ImprimirOS />);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("pedido cancelado não gera ordem de serviço", () => {
    montar({ status: "cancelado" });
    render(<ImprimirOS />);
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByText(/não tem ordem de serviço/)).toBeTruthy();
  });
});

describe("recibo", () => {
  it("com pagamento parcial, mostra o recebido por extenso e o que falta", () => {
    montar({}, [pagamento("g1", 400)]);
    render(<ImprimirRecibo />);
    expect(texto()).toContain("Recebemos de Cláudia Martins, CPF 000.000.011-00, a quantia de R$ 400,00 (quatrocentos reais)");
    expect(texto()).toContain("Desconto (10%)− R$ 83,00");
    expect(texto()).toContain("TotalR$ 747,00");
    expect(texto()).toContain("Falta pagar: R$ 347,00");
  });

  it("soma só o que foi pago neste pedido, em ordem de data e com as parcelas do cartão", () => {
    montar({}, [
      pagamento("g1", 347, { forma: "credito", parcelas: 3, data: "2026-12-24" }),
      pagamento("g2", 400),
      pagamento("g3", 50, { status: "cancelado" }),
      pagamento("g4", 60, { status: "pendente", forma: "boleto" }),
      pagamento("g5", 999, { pedidoId: "outro" }),
    ]);
    render(<ImprimirRecibo />);
    const linhas = within(folha()).getAllByRole("row").map((l) => l.textContent!.replace(/\s/g, " "));
    expect(linhas.slice(-2)).toEqual(["15/12/2026PixR$ 400,00", "24/12/2026Cartão de crédito 3xR$ 347,00"]);
    expect(texto()).toContain("R$ 747,00 (setecentos e quarenta e sete reais)");
    expect(texto()).toContain("Pedido quitado");
    expect(texto()).not.toContain("Falta pagar");
  });

  it("sem pagamento, é comprovante e não diz que recebeu", () => {
    montar();
    render(<ImprimirRecibo />);
    expect(within(folha()).getByRole("heading", { name: "Comprovante de pedido" })).toBeTruthy();
    expect(texto()).not.toContain("Recebemos");
    expect(texto()).toContain("Nenhum pagamento recebido");
    expect(texto()).toContain("Falta pagar: R$ 747,00");
  });

  it("lista só os boletos em aberto, por vencimento", () => {
    montar({}, [pagamento("g1", 100, { forma: "boleto" })], [
      boleto(3, "2027-02-10"),
      boleto(2, "2027-01-10"),
      boleto(1, "2026-12-10", { status: "pago" }),
    ]);
    render(<ImprimirRecibo />);
    expect(within(folha()).getAllByRole("listitem").map((l) => l.textContent!.replace(/\s/g, " "))).toEqual([
      "Parcela 2/3 · 10/01/2027 · R$ 100,00",
      "Parcela 3/3 · 10/02/2027 · R$ 100,00",
    ]);
  });

  it("pedido entregue mostra quem retirou", () => {
    montar({ status: "entregue", dataRetirada: "2026-12-24", retiradoPor: "Lívia (filha)" }, [pagamento("g1", 747)]);
    render(<ImprimirRecibo />);
    expect(texto()).toContain("24/12/2026 por Lívia (filha)");
    expect(texto()).not.toContain("Previsão");
  });

  it("pedido cancelado avisa e não cobra saldo", () => {
    montar({ status: "cancelado" }, [pagamento("g1", 100)], [boleto(1, "2027-01-10")]);
    render(<ImprimirRecibo />);
    expect(texto()).toContain("Pedido cancelado");
    expect(texto()).toContain("R$ 100,00 (cem reais)");
    expect(texto()).not.toMatch(/Falta pagar|quitado|Boletos a pagar/);
  });

  it("sem CPF e sem lentes, não deixa campo vazio", () => {
    montar({ cliente: { nome: "Ana", cpf: "", telefone: "" }, lentes: "", valorLentes: 0 }, [pagamento("g1", 1)]);
    render(<ImprimirRecibo />);
    expect(texto()).toContain("Recebemos de Ana, a quantia de R$ 1,00 (um real)");
    expect(texto()).not.toMatch(/CPF|Lentes/);
  });

  it("avisa que não substitui a nota fiscal", () => {
    montar();
    render(<ImprimirRecibo />);
    expect(texto()).toContain("não substitui a nota fiscal");
  });
});

describe.each([
  ["ordem de serviço", ImprimirOS],
  ["recibo", ImprimirRecibo],
])("tela de impressão: %s", (_, Tela) => {
  it("o botão imprime, e a barra não sai no papel", () => {
    montar();
    render(<Tela />);
    const botao = screen.getByRole("button", { name: "Imprimir / PDF" });
    fireEvent.click(botao);
    expect(print).toHaveBeenCalledOnce();
    expect(botao.closest(".print\\:hidden")).toBeTruthy();
    expect(folha().closest(".print\\:hidden")).toBeNull();
  });

  it("pedido inexistente não quebra", () => {
    montar();
    m.id = "nao-existe";
    render(<Tela />);
    expect(screen.getByText("Pedido não encontrado.")).toBeTruthy();
  });
});

describe("links no pedido", () => {
  const links = () => screen.getAllByRole("link").map((l) => l.getAttribute("href"));

  it("oferece as duas folhas", () => {
    montar({}, [pagamento("g1", 100)]);
    render(<DetalhePedido />);
    expect(links()).toEqual(expect.arrayContaining(["/pedidos/p1/os", "/pedidos/p1/recibo"]));
    expect(screen.getByRole("link", { name: "Recibo" })).toBeTruthy();
  });

  it("sem pagamento, o link se chama Comprovante", () => {
    montar();
    render(<DetalhePedido />);
    expect(screen.getByRole("link", { name: "Comprovante" })).toBeTruthy();
  });

  it("cancelado só oferece o comprovante", () => {
    montar({ status: "cancelado" });
    render(<DetalhePedido />);
    expect(links()).not.toContain("/pedidos/p1/os");
    expect(links()).toContain("/pedidos/p1/recibo");
  });
});
