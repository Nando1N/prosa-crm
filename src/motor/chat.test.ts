import { describe, expect, it } from "vitest";
import { agruparChats, grupoDoChat, TAMANHO_DO_TITULO, tituloDoChat, tituloEscrito } from "./chat";

describe("RN-42: o nome da conversa", () => {
  it("usa a primeira pergunta, numa linha só", () => {
    expect(tituloDoChat("  Quem está\n esfriando?  ")).toBe("Quem está esfriando?");
  });
  it("corta numa palavra inteira e avisa com reticências", () => {
    const t = tituloDoChat("Liguei para o Roberto hoje cedo e ele disse que vai pensar na proposta até sexta-feira que vem");
    expect(t.length).toBeLessThanOrEqual(TAMANHO_DO_TITULO);
    expect(t.endsWith("…")).toBe(true);
    expect(t).toBe("Liguei para o Roberto hoje cedo e ele disse que vai pensar…");
  });
  it("corta mesmo sem espaço", () => {
    expect(tituloDoChat("a".repeat(200)).length).toBe(TAMANHO_DO_TITULO);
  });
  it("no print, vale o que a pessoa escreveu junto", () => {
    expect(tituloDoChat("📷 2 prints\né do Roberto Alves")).toBe("é do Roberto Alves");
    expect(tituloDoChat("📷 1 print")).toBe("Print da conversa");
  });
  it("sem texto, tem um nome padrão", () => {
    expect(tituloDoChat("   ")).toBe("Nova conversa");
  });
  it("o nome escrito fica numa linha, no tamanho; vazio não vale", () => {
    expect(tituloEscrito("  Metas   de\njaneiro ")).toBe("Metas de janeiro");
    expect(tituloEscrito("x".repeat(90))).toHaveLength(TAMANHO_DO_TITULO);
    expect(tituloEscrito("  \n ")).toBeNull();
  });
});

describe("RN-42: a lista de conversas por dia", () => {
  const hoje = "2026-12-28";
  it("usa o dia de São Paulo", () => {
    // 02h de 29/12 em UTC ainda é 28/12, 23h, em São Paulo.
    expect(grupoDoChat("2026-12-29T02:00:00Z", hoje)).toBe("Hoje");
    expect(grupoDoChat("2026-12-28T02:00:00Z", hoje)).toBe("Ontem");
    expect(grupoDoChat("2026-12-21T15:00:00Z", hoje)).toBe("Nos últimos 7 dias");
    expect(grupoDoChat("2026-12-20T15:00:00Z", hoje)).toBe("Antes");
  });
  it("mantém a ordem e esconde a parte vazia", () => {
    const chats = [
      { id: "a", usadaEm: "2026-12-28T15:00:00Z" },
      { id: "b", usadaEm: "2026-12-28T12:00:00Z" },
      { id: "c", usadaEm: "2026-11-01T12:00:00Z" },
    ];
    expect(agruparChats(chats, hoje).map((g) => [g.grupo, g.chats.map((c) => c.id)])).toEqual([
      ["Hoje", ["a", "b"]],
      ["Antes", ["c"]],
    ]);
  });
});
