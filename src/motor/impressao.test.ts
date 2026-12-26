import { describe, expect, it } from "vitest";
import { filtrarNovas, imprimir } from "./impressao";
import { separarMensagens } from "./whatsapp";

const CLIENTE = "cliente-1";

const conversaAndroid = [
  "25/12/2026 16:40 - Rafael Consultor: Oi Juliana, conseguiu ver a cotação?",
  "25/12/2026 16:52 - Juliana Prado: Vi sim!",
  "25/12/2026 16:52 - Juliana Prado: ok",
  "25/12/2026 16:52 - Juliana Prado: ok",
].join("\n");

describe("RN-17: a mesma mensagem nunca é lida duas vezes", () => {
  it("colar a mesma conversa duas vezes não traz nada novo", () => {
    const primeira = imprimir(CLIENTE, separarMensagens(conversaAndroid).mensagens);
    const segunda = imprimir(CLIENTE, separarMensagens(conversaAndroid).mensagens);
    expect(filtrarNovas(segunda, primeira.map((m) => m.impressao))).toEqual([]);
  });

  it("colar a conversa com mensagens a mais traz só as novas", () => {
    const antes = imprimir(CLIENTE, separarMensagens(conversaAndroid).mensagens);
    const depois = imprimir(
      CLIENTE,
      separarMensagens(`${conversaAndroid}\n26/12/2026 09:00 - Juliana Prado: Fechado, pode mandar o contrato`).mensagens,
    );
    const novas = filtrarNovas(depois, antes.map((m) => m.impressao));
    expect(novas.map((m) => m.texto)).toEqual(["Fechado, pode mandar o contrato"]);
  });

  it("dois 'ok' iguais no mesmo minuto são duas mensagens", () => {
    const impressas = imprimir(CLIENTE, separarMensagens(conversaAndroid).mensagens);
    expect(new Set(impressas.map((m) => m.impressao)).size).toBe(4);
  });

  it("a mesma mensagem vinda do iPhone (com segundos) e do Web (sem) tem a mesma impressão", () => {
    const iphone = imprimir(CLIENTE, separarMensagens("[25/12/2026, 16:52:37] Juliana Prado: Vi sim!").mensagens);
    const web = imprimir(CLIENTE, separarMensagens("[16:52, 25/12/2026] Juliana Prado: Vi sim!").mensagens);
    expect(iphone[0]?.impressao).toBe(web[0]?.impressao);
  });

  it("a mesma mensagem em clientes diferentes tem impressões diferentes", () => {
    const mensagens = separarMensagens(conversaAndroid).mensagens;
    expect(imprimir("cliente-1", mensagens)[0]?.impressao).not.toBe(imprimir("cliente-2", mensagens)[0]?.impressao);
  });

  it("ignora diferença de espaços e maiúsculas que a cópia às vezes cria", () => {
    const a = imprimir(CLIENTE, separarMensagens("25/12/2026 16:52 - Juliana Prado: Vi  sim!").mensagens);
    const b = imprimir(CLIENTE, separarMensagens("25/12/2026 16:52 - Juliana Prado: vi sim!").mensagens);
    expect(a[0]?.impressao).toBe(b[0]?.impressao);
  });
});
