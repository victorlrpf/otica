// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Dados } from "@/lib/types";

const m = vi.hoisted(() => ({ replace: vi.fn(), editar: vi.fn(), dados: null as unknown }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: m.replace, back: vi.fn() }),
  useParams: () => ({ id: "p1" }),
}));
vi.mock("@/lib/store", async (original) => ({
  ...(await original<typeof import("@/lib/store")>()),
  useDados: () => m.dados,
  editarPedido: m.editar,
}));

import { EditarPedido } from "./EditarPedido";

const pedido = {
  id: "p1",
  numero: 14,
  cliente: { nome: "Cláudia Martins", cpf: "000.000.011-00", telefone: "(19) 90000-0011", endereco: "Rua A, 1" },
  armacao: "Colcci",
  valorArmacao: 450,
  lentes: "Visão simples",
  valorLentes: 380,
  descontoPercentual: 12.5,
  desconto: 103.75,
  valorTotal: 726.25,
  receita: {
    od: { esferico: "+2,50", cilindrico: "-1,00", eixo: "75" },
    oe: { esferico: "+2,75", cilindrico: "-0,75", eixo: "105" },
    adicao: "",
    dnp: "31/32",
    medico: "Dra. Paula",
  },
  dataPedido: "2026-12-15",
  previsaoEntrega: "",
  status: "pronto",
  observacoes: "Cliente prefere manhã",
} as const;

function abrir(status: string = pedido.status) {
  m.dados = {
    pedidos: [{ ...pedido, status }],
    pagamentos: [
      { id: "g1", pedidoId: "p1", valor: 400, status: "pago" },
      { id: "g2", pedidoId: "p1", valor: 100, status: "pendente" },
      { id: "g3", pedidoId: "p1", valor: 900, status: "cancelado" },
    ],
    boletos: [],
  } as unknown as Dados;
  render(<EditarPedido />);
}
const mudar = (rotulo: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const salvar = () => fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

beforeEach(() => {
  m.replace.mockReset();
  m.editar.mockReset().mockResolvedValue(undefined);
});
afterEach(cleanup);

it("salvar sem mexer em nada devolve o pedido igual", async () => {
  abrir();
  salvar();
  await waitFor(() => expect(m.replace).toHaveBeenCalledWith("/pedidos/p1"));
  expect(m.editar).toHaveBeenCalledWith("p1", {
    cliente: pedido.cliente,
    armacao: pedido.armacao,
    valorArmacao: 450,
    lentes: pedido.lentes,
    valorLentes: 380,
    descontoPercentual: 12.5,
    receita: pedido.receita,
    dataPedido: "2026-12-15",
    previsaoEntrega: "",
    observacoes: pedido.observacoes,
  });
});

it("envia o nome, o valor e o grau corrigidos", async () => {
  abrir();
  mudar("Nome *", "Cláudia Souza");
  mudar("Valor da armação (R$)", "1.500,50");
  mudar("Eixo OD", "80");
  salvar();
  await waitFor(() => expect(m.editar).toHaveBeenCalledOnce());
  const input = m.editar.mock.calls[0][1];
  expect(input).toMatchObject({ cliente: { nome: "Cláudia Souza" }, valorArmacao: 1500.5 });
  expect(input.receita.od.eixo).toBe("80");
  expect(input.receita.oe).toEqual(pedido.receita.oe);
});

it("aceita total igual ao já cobrado e recusa um centavo a menos", async () => {
  abrir();
  mudar("Valor das lentes (R$)", "");
  mudar(/^Desconto/, "");
  mudar("Valor da armação (R$)", "499,99");
  salvar();
  expect(screen.getByText(/não pode ficar abaixo de R\$\s500,00/)).toBeTruthy();
  expect(m.editar).not.toHaveBeenCalled();
  mudar("Valor da armação (R$)", "500,00");
  salvar();
  await waitFor(() => expect(m.editar).toHaveBeenCalledOnce());
});

it("se falhar ao salvar, fica na tela com o que foi digitado", async () => {
  m.editar.mockRejectedValue(new Error("sem conexão"));
  abrir();
  mudar("Nome *", "Cláudia Souza");
  salvar();
  await waitFor(() => expect(m.editar).toHaveBeenCalledOnce());
  await screen.findByRole("button", { name: "Salvar alterações" });
  expect((screen.getByLabelText("Nome *") as HTMLInputElement).value).toBe("Cláudia Souza");
  expect(m.replace).not.toHaveBeenCalled();
});

it.each(["entregue", "cancelado"])("pedido %s não abre o formulário", (status) => {
  abrir(status);
  expect(screen.getByText(/não pode mais ser editado/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Salvar alterações" })).toBeNull();
});
