import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listarAutores, recortarRecentes, separarMensagens } from "./whatsapp";

const exemplo = (nome: string) => readFileSync(new URL(`./__exemplos__/${nome}`, import.meta.url), "utf8");

describe("separarMensagens: exportação do Android", () => {
  const { mensagens, linhasSoltas } = separarMensagens(exemplo("android.txt"));

  it("ignora o aviso de criptografia e separa cada mensagem", () => {
    expect(mensagens).toHaveLength(11);
    expect(linhasSoltas).toBe(0);
    expect(mensagens[0]).toEqual({
      enviadaEm: "2026-12-25T09:14:00-03:00",
      autor: "Rafael Consultor",
      texto: "Bom dia, Marcos! Aqui é o Rafael, da proteção veicular. Vi que você pediu uma cotação pro seu Onix 2019.",
      tipo: "texto",
    });
  });

  it("junta as linhas de uma mensagem longa, inclusive a linha em branco", () => {
    expect(mensagens[3]?.texto).toBe(
      "Fica R$ 189,90 por mês, com carro reserva e guincho 24h.\nCobre roubo, furto, colisão e terceiros até R$ 50 mil.\n\nPosso te mandar o resumo por aqui?",
    );
  });

  it("marca mídia oculta e mensagem apagada", () => {
    expect(mensagens[4]).toMatchObject({ texto: "<Mídia oculta>", tipo: "midia" });
    expect(mensagens[6]).toMatchObject({ texto: "Mensagem apagada", tipo: "apagada" });
  });

  it("mantém mensagens repetidas, que são mensagens diferentes", () => {
    expect(mensagens.filter((m) => m.texto === "ok")).toHaveLength(2);
  });

  it("lista os autores na ordem em que aparecem", () => {
    expect(listarAutores(mensagens)).toEqual(["Rafael Consultor", "Marcos Lima"]);
  });
});

describe("separarMensagens: exportação do iPhone", () => {
  const { mensagens } = separarMensagens(exemplo("iphone.txt"));

  it("entende segundos, colchetes, CRLF, nome com emoji e tira os caracteres invisíveis", () => {
    expect(mensagens).toHaveLength(7);
    expect(mensagens[0]).toEqual({
      enviadaEm: "2026-12-25T14:03:11-03:00",
      autor: "Dona Cida 🌻",
      texto: "Boa tarde moço, é sobre a proteção do Fiat Uno",
      tipo: "texto",
    });
    expect(mensagens[2]?.texto).toBe("2012\nmas ele é bem cuidado viu");
  });

  it("marca áudio ocultado, anexo e mensagem apagada", () => {
    expect(mensagens.map((m) => m.tipo)).toEqual(["texto", "texto", "texto", "midia", "midia", "apagada", "texto"]);
  });
});

describe("separarMensagens: cópia do WhatsApp Web", () => {
  const { mensagens } = separarMensagens(exemplo("web.txt"));

  it("entende a hora antes da data", () => {
    expect(mensagens).toHaveLength(4);
    expect(mensagens[1]).toEqual({
      enviadaEm: "2026-12-25T16:52:00-03:00",
      autor: "Juliana Prado",
      texto: "Vi sim!",
      tipo: "texto",
    });
    expect(mensagens[3]?.texto).toBe("Combinado! Te chamo segunda de manhã então 😊");
  });
});

describe("separarMensagens: casos de borda", () => {
  it("aceita ano com dois dígitos e vírgula no Android", () => {
    const { mensagens } = separarMensagens("05/01/27, 8:07 - Ana: oi");
    expect(mensagens[0]?.enviadaEm).toBe("2027-01-05T08:07:00-03:00");
  });

  it("não confunde data impossível com começo de mensagem", () => {
    const { mensagens } = separarMensagens("25/12/2026 09:00 - Ana: o boleto vence\n31/02/2026 10:00 - isso não é data");
    expect(mensagens).toHaveLength(1);
    expect(mensagens[0]?.texto).toBe("o boleto vence\n31/02/2026 10:00 - isso não é data");
  });

  it("ignora avisos do sistema sem autor", () => {
    const { mensagens } = separarMensagens("25/12/2026 09:00 - Ana mudou o número de telefone\n25/12/2026 09:01 - Ana: oi");
    expect(mensagens).toHaveLength(1);
  });

  it("conta texto solto que não é conversa, para a tela tratar como anotação", () => {
    const resultado = separarMensagens("Liguei pro cliente, ele quer a cotação do Gol.\nRetornar sexta.");
    expect(resultado.mensagens).toHaveLength(0);
    expect(resultado.linhasSoltas).toBe(2);
  });

  it("devolve vazio para texto vazio", () => {
    expect(separarMensagens("")).toEqual({ mensagens: [], linhasSoltas: 0 });
  });
});

describe("recortarRecentes", () => {
  const linha = (i: number) => `${String((i % 28) + 1).padStart(2, "0")}/11/2026 10:${String(i % 60).padStart(2, "0")} - Marcos: mensagem número ${i}\ncom uma segunda linha`;
  const longa = Array.from({ length: 2000 }, (_, i) => linha(i)).join("\n");

  it("conversa curta passa inteira", () => {
    expect(recortarRecentes("26/12/2026 14:02 - Marcos: oi", 30000)).toEqual({ texto: "26/12/2026 14:02 - Marcos: oi", cortou: false });
  });

  it("conversa longa fica com o final, começando numa mensagem inteira", () => {
    const r = recortarRecentes(longa, 30000);
    expect(r.cortou).toBe(true);
    expect(r.texto.length).toBeLessThanOrEqual(30000);
    expect(r.texto.endsWith("mensagem número 1999\ncom uma segunda linha")).toBe(true);
    const { mensagens, linhasSoltas } = separarMensagens(r.texto);
    expect(linhasSoltas).toBe(0);
    expect(mensagens[0]?.texto).toMatch(/^mensagem número \d+\ncom uma segunda linha$/);
  });
});
