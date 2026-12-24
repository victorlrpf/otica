import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Dados, Pagamento } from "./types";

type Linha = Record<string, unknown>;

/** Banco falso em memória: aplica os updates com os filtros eq, como o Supabase. */
const banco = vi.hoisted(() => ({
  tabelas: {} as Record<string, Record<string, unknown>[]>,
  falharEm: "",
}));

vi.mock("./supabase/cliente", () => ({
  supabaseNavegador: () => ({
    from(tabela: string) {
      let patch: Linha | null = null;
      const filtros: [string, unknown][] = [];
      const consulta = {
        select: () => consulta,
        order: () => consulta,
        update: (p: Linha) => {
          patch = p;
          return consulta;
        },
        eq: (coluna: string, valor: unknown) => {
          filtros.push([coluna, valor]);
          return consulta;
        },
        then(resolver: (r: { data: Linha[] | null; error: { message: string } | null }) => void) {
          if (patch && banco.falharEm === tabela) {
            return resolver({ data: null, error: { message: "sem conexão" } });
          }
          const linhas = banco.tabelas[tabela].filter((l) => filtros.every(([c, v]) => l[c] === v));
          if (patch) linhas.forEach((l) => Object.assign(l, patch));
          resolver({ data: linhas, error: null });
        },
      };
      return consulta;
    },
  }),
}));

import { cancelarPedido, registrarRetirada, saldoPedido, saldoSemCobranca, valorDoDesconto } from "./store";

const status = (tabela: string) =>
  Object.fromEntries(banco.tabelas[tabela].map((l) => [l.id, l.status]));

beforeEach(() => {
  vi.stubGlobal("alert", vi.fn());
  banco.falharEm = "";
  banco.tabelas = {
    pedidos: [
      { id: "p1", status: "producao" },
      { id: "p2", status: "producao" },
    ],
    boletos: [
      { id: "b1", pedido_id: "p1", status: "aberto" },
      { id: "b2", pedido_id: "p1", status: "pago" },
      { id: "b3", pedido_id: "p2", status: "aberto" },
    ],
    pagamentos: [
      { id: "g1", pedido_id: "p1", boleto_id: "b1", status: "pendente" },
      { id: "g2", pedido_id: "p1", boleto_id: "b2", status: "pago" },
      { id: "g3", pedido_id: "p2", boleto_id: "b3", status: "pendente" },
    ],
  };
});

describe("cancelarPedido", () => {
  it("cancela só as cobranças em aberto do próprio pedido", async () => {
    await cancelarPedido("p1");
    expect(status("pedidos")).toEqual({ p1: "cancelado", p2: "producao" });
    expect(status("boletos")).toEqual({ b1: "cancelado", b2: "pago", b3: "aberto" });
    expect(status("pagamentos")).toEqual({ g1: "cancelado", g2: "pago", g3: "pendente" });
  });

  it.each(["boletos", "pagamentos"])("se falhar em %s, o pedido continua ativo e o erro aparece", async (tabela) => {
    banco.falharEm = tabela;
    await expect(cancelarPedido("p1")).rejects.toThrow("sem conexão");
    expect(status("pedidos").p1).toBe("producao");
    expect(alert).toHaveBeenCalledOnce();
  });
});

describe("registrarRetirada", () => {
  it("grava quem retirou e a data", async () => {
    await registrarRetirada("p1", "Ana", "2026-12-24");
    expect(banco.tabelas.pedidos[0]).toMatchObject({
      status: "entregue",
      retirado_por: "Ana",
      data_retirada: "2026-12-24",
    });
  });

  it("falha quando nenhuma linha é alterada (RLS ou pedido inexistente)", async () => {
    await expect(registrarRetirada("nao-existe", "Ana", "2026-12-24")).rejects.toThrow("não foi alterado");
  });
});

describe("saldos", () => {
  const pagamento = (valor: number, st: Pagamento["status"]) => ({ pedidoId: "p1", valor, status: st });
  const dados = (...pagamentos: ReturnType<typeof pagamento>[]) =>
    ({ pedidos: [{ id: "p1", valorTotal: 100.3 }], pagamentos, boletos: [] }) as unknown as Dados;

  it("desconta só o que foi pago; o pendente conta como já cobrado", () => {
    const d = dados(pagamento(50.1, "pago"), pagamento(20, "pendente"), pagamento(30, "cancelado"));
    expect(saldoPedido(d, "p1")).toBe(50.2);
    expect(saldoSemCobranca(d, "p1")).toBe(30.2);
  });

  it("nunca fica negativo", () => {
    expect(saldoPedido(dados(pagamento(200, "pago")), "p1")).toBe(0);
  });
});

describe("valorDoDesconto", () => {
  it.each([
    [500, 10, 50],
    [99.99, 33.33, 33.33],
    [10.05, 50, 5.03], // meio centavo arredonda para cima, como o round() do Postgres
    [100, 0, 0],
    [100, 100, 100],
  ])("%d com %d%% = %d", (subtotal, percentual, esperado) => {
    expect(valorDoDesconto(subtotal, percentual)).toBe(esperado);
  });
});
