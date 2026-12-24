import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FormaPagamento } from "./types";

const banco = vi.hoisted(() => ({
  inseridos: [] as Record<string, unknown>[],
  erro: null as { message: string } | null,
}));

vi.mock("./supabase/cliente", () => ({
  supabaseNavegador: () => ({
    from: () => ({
      insert: async (linha: Record<string, unknown>) => {
        if (!banco.erro) banco.inseridos.push(linha);
        return { data: null, error: banco.erro };
      },
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    }),
  }),
}));

import { descreverForma } from "./format";
import { registrarPagamento } from "./store";

const pagar = (forma: FormaPagamento, parcelas: number, valor = 347) =>
  registrarPagamento({ pedidoId: "p1", valor, forma, parcelas, data: "2026-12-24", observacao: "" });

beforeEach(() => {
  vi.stubGlobal("alert", vi.fn());
  banco.inseridos = [];
  banco.erro = null;
});

describe("registrarPagamento", () => {
  it("crédito grava o valor total, já pago, com as parcelas", async () => {
    await pagar("credito", 3);
    expect(banco.inseridos).toEqual([
      expect.objectContaining({ pedido_id: "p1", forma: "credito", parcelas: 3, valor: 347, status: "pago" }),
    ]);
  });

  it.each(["debito", "pix", "dinheiro", "boleto"] as const)("%s nunca leva parcelas", async (forma) => {
    await pagar(forma, 6);
    expect(banco.inseridos[0]).toMatchObject({ forma, parcelas: 1 });
  });

  it("se o banco recusar, avisa e devolve o erro", async () => {
    banco.erro = { message: "recusado" };
    await expect(pagar("credito", 2)).rejects.toThrow("recusado");
    expect(alert).toHaveBeenCalledOnce();
  });
});

describe("descreverForma", () => {
  it.each([
    ["credito", 3, "Cartão de crédito 3x"],
    ["credito", 1, "Cartão de crédito"],
    ["debito", 1, "Cartão de débito"],
    ["pix", 1, "Pix"],
  ] as const)("%s em %d = %s", (forma, parcelas, texto) => {
    expect(descreverForma({ forma, parcelas })).toBe(texto);
  });
});
