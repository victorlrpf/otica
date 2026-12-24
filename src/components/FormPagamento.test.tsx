// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Dados } from "@/lib/types";

const registrar = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/store", async (original) => ({
  ...(await original<typeof import("@/lib/store")>()),
  registrarPagamento: registrar,
}));

import { FormPagamento } from "./Formularios";

const dados = {
  pedidos: [{ id: "p1", numero: 14, valorTotal: 347, status: "pronto", cliente: { nome: "Ana" } }],
  pagamentos: [],
  boletos: [],
} as unknown as Dados;

const concluir = vi.fn();
const escolher = (nome: string) => fireEvent.click(screen.getByRole("radio", { name: nome }));
const enviar = () => fireEvent.click(screen.getByRole("button", { name: /Registrar pagamento/ }));

beforeEach(() => {
  registrar.mockReset().mockResolvedValue(undefined);
  concluir.mockReset();
  render(<FormPagamento d={dados} pedidoId="p1" aoConcluir={concluir} />);
});
afterEach(cleanup);

it("só mostra as parcelas no crédito", () => {
  expect(screen.queryByLabelText("Parcelas no cartão")).toBeNull();
  escolher("Cartão de crédito");
  expect(screen.getByLabelText("Parcelas no cartão")).toBeTruthy();
  escolher("Cartão de débito");
  expect(screen.queryByLabelText("Parcelas no cartão")).toBeNull();
});

it("registra o saldo no crédito em 3x", async () => {
  escolher("Cartão de crédito");
  fireEvent.change(screen.getByLabelText("Parcelas no cartão"), { target: { value: "3" } });
  enviar();
  await waitFor(() => expect(concluir).toHaveBeenCalledOnce());
  expect(registrar).toHaveBeenCalledWith(
    expect.objectContaining({ pedidoId: "p1", forma: "credito", parcelas: 3, valor: 347 }),
  );
});

it("não registra valor maior que o saldo no cartão", () => {
  escolher("Cartão de débito");
  fireEvent.change(screen.getByLabelText("Valor (R$)"), { target: { value: "400,00" } });
  enviar();
  expect(screen.getByText(/Valor maior que o saldo/)).toBeTruthy();
  expect(registrar).not.toHaveBeenCalled();
});

it("se falhar ao salvar, o formulário continua aberto com as parcelas escolhidas", async () => {
  registrar.mockRejectedValue(new Error("sem conexão"));
  escolher("Cartão de crédito");
  fireEvent.change(screen.getByLabelText("Parcelas no cartão"), { target: { value: "5" } });
  enviar();
  await waitFor(() => expect(registrar).toHaveBeenCalledOnce());
  await screen.findByRole("button", { name: "Registrar pagamento via Cartão de crédito" });
  expect(concluir).not.toHaveBeenCalled();
  expect((screen.getByLabelText("Parcelas no cartão") as HTMLSelectElement).value).toBe("5");
});
