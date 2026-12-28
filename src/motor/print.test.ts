import { describe, expect, it } from "vitest";
import { conversaDoPrint, nomeDoContato } from "./print";
import { separarMensagens } from "./whatsapp";

describe("RN-40: o print vira conversa", () => {
  it("no formato que o leitor do WhatsApp entende, com o lado certo", () => {
    const texto = conversaDoPrint(
      [
        { lado: "cliente", hora: "14:02", texto: "Boa tarde! Quanto fica pro meu Onix 2019?" },
        { lado: "consultor", hora: "14:05", texto: "Boa tarde, Marcos! Já te mando" },
        { lado: "cliente", hora: null, texto: "Moro em Campinas" },
      ],
      { cliente: "Marcos Vieira", consultor: "Rafael Souza", data: null, hoje: "2026-12-28" },
    );
    expect(texto.split("\n")[2]).toBe("28/12/2026 14:06 - Marcos Vieira: Moro em Campinas");
    const { mensagens } = separarMensagens(texto);
    expect(mensagens.map((m) => m.autor)).toEqual(["Marcos Vieira", "Rafael Souza", "Marcos Vieira"]);
    expect(mensagens[0]!.texto).toBe("Boa tarde! Quanto fica pro meu Onix 2019?");
  });
  it("usa a data do print quando aparece, e sem hora nenhuma começa ao meio-dia", () => {
    const texto = conversaDoPrint([{ lado: "cliente", hora: null, texto: "oi" }], { cliente: "Ana", consultor: "Rafael", data: "20/12/2026", hoje: "2026-12-28" });
    expect(texto).toBe("20/12/2026 12:00 - Ana: oi");
  });
  it("nome do topo do print: gente vira nome; número, não", () => {
    expect(nomeDoContato("Marcos Vieira")).toBe("Marcos Vieira");
    expect(nomeDoContato("+55 11 99999-0000")).toBeNull();
    expect(nomeDoContato(null)).toBeNull();
  });
});
