import { describe, expect, it } from "vitest";
import { formatarTelefone, linkWhatsApp, normalizarTelefone } from "./telefone";

describe("telefone", () => {
  it("normaliza os jeitos comuns de escrever um celular", () => {
    for (const t of ["(11) 98765-4321", "11987654321", "+55 11 98765-4321", "55 11 98765 4321", "011987654321"]) {
      expect(normalizarTelefone(t), t).toBe("+5511987654321");
    }
  });

  it("aceita fixo com 10 dígitos", () => {
    expect(normalizarTelefone("(19) 3232-1010")).toBe("+551932321010");
  });

  it("recusa o que não é telefone brasileiro", () => {
    expect(normalizarTelefone("123")).toBeNull();
    expect(normalizarTelefone("(11) 88765-4321")).toBeNull();
    expect(normalizarTelefone("(05) 98765-4321")).toBeNull();
  });

  it("formata para a tela", () => {
    expect(formatarTelefone("+5511987654321")).toBe("(11) 98765-4321");
    expect(formatarTelefone("+551932321010")).toBe("(19) 3232-1010");
  });

  it("RN-21: o link do WhatsApp tem só dígitos e o texto codificado", () => {
    expect(linkWhatsApp("(11) 98765-4321", "Oi, Marcos! Tudo bem? 😊")).toBe(
      "https://wa.me/5511987654321?text=Oi%2C%20Marcos!%20Tudo%20bem%3F%20%F0%9F%98%8A",
    );
  });

  it("RN-21: sem telefone válido, não há link", () => {
    expect(linkWhatsApp("", "Oi")).toBeNull();
  });
});
