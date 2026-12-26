import { describe, expect, it } from "vitest";
import { conversaDeExemplo } from "./exemplo";
import { listarAutores, separarMensagens } from "./whatsapp";

describe("conversa de exemplo", () => {
  const agora = new Date("2026-12-27T02:30:00Z"); // 26/12, 23h30 em São Paulo

  it("é lida pelo leitor do WhatsApp, com a data de hoje em São Paulo", () => {
    const { mensagens, linhasSoltas } = separarMensagens(conversaDeExemplo("Marcos Lima", "Rafael Souza", agora));
    expect(mensagens).toHaveLength(7);
    expect(linhasSoltas).toBe(0);
    expect(mensagens[0]?.enviadaEm.startsWith("2026-12-26T09:12")).toBe(true);
    expect(listarAutores(mensagens)).toEqual(["Marcos", "Rafael"]);
  });
});
