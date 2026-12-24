import { describe, expect, it } from "vitest";
import { empresa } from "./config";
import { linkAvisoPronto } from "./whatsapp";

const pedido = (telefone: string, nome = "Cláudia Martins") => ({
  numero: 14,
  cliente: { nome, cpf: "", telefone },
});

describe("linkAvisoPronto", () => {
  it("abre a conversa no número com 55 e a mensagem preenchida", () => {
    const url = new URL(linkAvisoPronto(pedido("(19) 90000-0011"))!);
    expect(url.origin + url.pathname).toBe("https://wa.me/5519900000011");
    expect(url.searchParams.get("text")).toBe(
      `Olá, Cláudia! Aqui é da ${empresa.nome}. Seus óculos (pedido nº 14) estão prontos para retirada. Esperamos você!`,
    );
  });

  it("aceita telefone fixo com DDD", () => {
    expect(linkAvisoPronto(pedido("(19) 3000-0011"))).toContain("wa.me/551930000011?");
  });

  it("não deixa caracteres do nome quebrarem o link", () => {
    const url = new URL(linkAvisoPronto(pedido("19900000011", "A&B#1 Silva"))!);
    expect(url.searchParams.get("text")).toContain("Olá, A&B#1!");
    expect(url.hash).toBe("");
  });

  it.each(["", "90000-0011", "(19) 900"])("sem telefone completo (%s) não há link", (telefone) => {
    expect(linkAvisoPronto(pedido(telefone))).toBeNull();
  });
});
