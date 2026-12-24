// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ push: vi.fn(), registrar: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: m.push }),
  useSearchParams: () => new URLSearchParams("pedido=p1"),
}));

vi.mock("@/lib/store", async (original) => {
  const real = await original<typeof import("@/lib/store")>();
  const grau = { esferico: "", cilindrico: "", eixo: "" };
  const dados = {
    pedidos: [
      {
        id: "p1",
        numero: 1,
        status: "pronto",
        valorTotal: 0,
        armacao: "Armação",
        lentes: "Lentes",
        cliente: { nome: "Ana", cpf: "", telefone: "" },
        receita: { od: grau, oe: grau, adicao: "", dnp: "", medico: "" },
      },
    ],
    pagamentos: [],
    boletos: [],
  };
  return { ...real, useDados: () => dados, registrarRetirada: m.registrar };
});

import { Retirada } from "./Retirada";

function confirmarEntrega() {
  render(<Retirada />);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar entrega" }));
}

beforeEach(() => {
  m.push.mockReset();
  m.registrar.mockReset();
});
afterEach(cleanup);

describe("Retirada", () => {
  it("só avança depois que o banco confirma", async () => {
    let confirmar = () => {};
    m.registrar.mockReturnValue(new Promise<void>((r) => (confirmar = r)));
    confirmarEntrega();

    const botao = await screen.findByRole<HTMLButtonElement>("button", { name: "Registrando…" });
    expect(botao.disabled).toBe(true);
    expect(m.push).not.toHaveBeenCalled();

    confirmar();
    await waitFor(() => expect(m.push).toHaveBeenCalledWith("/pedidos/p1"));
  });

  it("se falhar, continua na tela e permite tentar de novo", async () => {
    m.registrar.mockRejectedValue(new Error("sem conexão"));
    confirmarEntrega();

    const botao = await screen.findByRole<HTMLButtonElement>("button", { name: "Confirmar entrega" });
    expect(botao.disabled).toBe(false);
    expect(m.registrar).toHaveBeenCalledOnce();
    expect(m.push).not.toHaveBeenCalled();
  });
});
