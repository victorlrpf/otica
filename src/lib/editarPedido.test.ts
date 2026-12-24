import { beforeEach, describe, expect, it, vi } from "vitest";

type Linha = Record<string, unknown>;

/** Banco falso em memória com os filtros eq e in, como o Supabase. */
const banco = vi.hoisted(() => ({ tabelas: {} as Record<string, Record<string, unknown>[]>, falharEm: "" }));

vi.mock("./supabase/cliente", () => ({
  supabaseNavegador: () => ({
    from(tabela: string) {
      let patch: Linha | null = null;
      const filtros: ((l: Linha) => boolean)[] = [];
      const consulta = {
        select: () => consulta,
        order: () => consulta,
        update: (p: Linha) => ((patch = p), consulta),
        eq: (c: string, v: unknown) => (filtros.push((l) => l[c] === v), consulta),
        in: (c: string, vs: unknown[]) => (filtros.push((l) => vs.includes(l[c])), consulta),
        then(resolver: (r: { data: Linha[] | null; error: { message: string } | null }) => void) {
          if (patch && banco.falharEm === tabela) return resolver({ data: null, error: { message: "sem conexão" } });
          const linhas = banco.tabelas[tabela].filter((l) => filtros.every((f) => f(l)));
          if (patch) linhas.forEach((l) => Object.assign(l, patch));
          resolver({ data: linhas, error: null });
        },
      };
      return consulta;
    },
  }),
}));

import { podeEditar } from "./pedidos";
import { editarPedido, receitaVazia, type NovoPedido } from "./store";

const input = (mudancas: Partial<NovoPedido> = {}): NovoPedido => ({
  cliente: { nome: " Ana Souza ", cpf: "1", telefone: "2", endereco: "Rua B" },
  armacao: "Nova",
  valorArmacao: 300,
  lentes: "Lente",
  valorLentes: 100,
  descontoPercentual: 10,
  receita: receitaVazia(),
  dataPedido: "2026-12-20",
  previsaoEntrega: "",
  observacoes: "",
  ...mudancas,
});

beforeEach(() => {
  vi.stubGlobal("alert", vi.fn());
  banco.falharEm = "";
  banco.tabelas = {
    pedidos: [
      { id: "p1", status: "pronto", cliente_nome: "Ana", data_pronto: "2026-12-22" },
      { id: "p2", status: "producao", cliente_nome: "Bia" },
    ],
    pagamentos: [
      { id: "g1", pedido_id: "p1", valor: 200, status: "pago" },
      { id: "g2", pedido_id: "p1", valor: "160.00", status: "pendente" },
      { id: "g3", pedido_id: "p1", valor: 999, status: "cancelado" },
      { id: "g4", pedido_id: "p2", valor: 999, status: "pago" },
    ],
    boletos: [
      { id: "b1", pedido_id: "p1", status: "aberto", sacado: { nome: "Ana" } },
      { id: "b2", pedido_id: "p1", status: "pago", sacado: { nome: "Ana" } },
      { id: "b3", pedido_id: "p2", status: "aberto", sacado: { nome: "Bia" } },
    ],
  };
});

describe("editarPedido", () => {
  it("grava só no pedido certo e não mexe na situação dele", async () => {
    await editarPedido("p1", input());
    expect(banco.tabelas.pedidos[0]).toMatchObject({
      cliente_nome: "Ana Souza",
      armacao: "Nova",
      desconto: 40,
      previsao_entrega: null,
      status: "pronto",
      data_pronto: "2026-12-22",
    });
    expect(banco.tabelas.pedidos[1].cliente_nome).toBe("Bia");
  });

  it("corrige o cliente só nos boletos em aberto do pedido", async () => {
    await editarPedido("p1", input());
    expect(banco.tabelas.boletos.map((b) => (b.sacado as { nome: string }).nome)).toEqual(["Ana Souza", "Ana", "Bia"]);
  });

  it("aceita total igual ao pago + boletos (R$ 360) e recusa menor", async () => {
    await editarPedido("p1", input());
    await expect(editarPedido("p1", input({ valorArmacao: 299 }))).rejects.toThrow("não pode ficar abaixo");
    expect(banco.tabelas.pedidos[0].valor_armacao).toBe(300);
    expect(alert).toHaveBeenCalledOnce();
  });

  it.each(["entregue", "cancelado"])("não altera pedido %s nem os boletos dele", async (status) => {
    banco.tabelas.pedidos[0].status = status;
    await expect(editarPedido("p1", input())).rejects.toThrow("não foi alterado");
    expect(banco.tabelas.pedidos[0].cliente_nome).toBe("Ana");
    expect(banco.tabelas.boletos[0].sacado).toEqual({ nome: "Ana" });
  });

  it("se os boletos falharem, avisa, e salvar de novo conclui a correção", async () => {
    banco.falharEm = "boletos";
    await expect(editarPedido("p1", input())).rejects.toThrow("sem conexão");
    banco.falharEm = "";
    await editarPedido("p1", input());
    expect(banco.tabelas.boletos[0].sacado).toMatchObject({ nome: "Ana Souza" });
  });
});

it.each([
  ["producao", true],
  ["pronto", true],
  ["entregue", false],
  ["cancelado", false],
] as const)("podeEditar: %s = %s", (status, esperado) => {
  expect(podeEditar({ status })).toBe(esperado);
});
