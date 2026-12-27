import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { separarMensagens } from "./whatsapp";
import { textoDoZip } from "./zip";

/** Monta um .zip mínimo, do jeito que o formato manda, para cada caso. */
function zip(arquivos: { nome: string; conteudo: string | Uint8Array; comprimir?: boolean }[]): Uint8Array {
  const locais: Buffer[] = [];
  const centrais: Buffer[] = [];
  let posicao = 0;
  for (const a of arquivos) {
    const nome = Buffer.from(a.nome, "utf8");
    const original = typeof a.conteudo === "string" ? Buffer.from(a.conteudo, "utf8") : Buffer.from(a.conteudo);
    const dados = a.comprimir === false ? original : deflateRawSync(original);
    const metodo = a.comprimir === false ? 0 : 8;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(metodo, 8);
    local.writeUInt32LE(dados.length, 18);
    local.writeUInt32LE(original.length, 22);
    local.writeUInt16LE(nome.length, 26);
    locais.push(local, nome, dados);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(metodo, 10);
    central.writeUInt32LE(dados.length, 20);
    central.writeUInt32LE(original.length, 24);
    central.writeUInt16LE(nome.length, 28);
    central.writeUInt32LE(posicao, 42);
    centrais.push(central, nome);
    posicao += 30 + nome.length + dados.length;
  }
  const diretorio = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(arquivos.length, 8);
  fim.writeUInt16LE(arquivos.length, 10);
  fim.writeUInt32LE(diretorio.length, 12);
  fim.writeUInt32LE(posicao, 16);
  return new Uint8Array(Buffer.concat([...locais, diretorio, fim]));
}

const ANDROID = "26/12/2026 14:02 - Marcos: Boa tarde! Quanto fica pra um Onix 2019?\n26/12/2026 14:05 - Rafael: Fica R$ 189 por mês.";

describe("textoDoZip", () => {
  it("lê o .zip do iPhone feito por um compactador de verdade, ignorando a foto", async () => {
    const bytes = new Uint8Array(readFileSync(join(__dirname, "__arquivos__", "conversa-iphone.zip")));
    const r = await textoDoZip(bytes);
    if (!r.ok) throw new Error(r.erro);
    expect(r.nome).toBe("_chat.txt");
    expect(r.texto.startsWith("[26/12/2026")).toBe(true); // sem a marca BOM do começo
    const { mensagens } = separarMensagens(r.texto);
    expect(mensagens.map((m) => m.autor)).toEqual(["Marcos Lima", "Rafael Souza", "Marcos Lima"]);
    expect(mensagens[0]?.texto).toContain("proteção");
  });

  it("acha a conversa do Android pelo .txt, mesmo com mídia junto", async () => {
    const bytes = zip([
      { nome: "PTT-20261226-WA0003.opus", conteudo: new Uint8Array(500), comprimir: false },
      { nome: "Conversa do WhatsApp com Marcos.txt", conteudo: ANDROID },
    ]);
    const r = await textoDoZip(bytes);
    expect(r).toEqual({ ok: true, nome: "Conversa do WhatsApp com Marcos.txt", texto: ANDROID });
  });

  it("lê arquivo guardado sem compressão", async () => {
    const r = await textoDoZip(zip([{ nome: "_chat.txt", conteudo: ANDROID, comprimir: false }]));
    expect(r.ok && r.texto).toBe(ANDROID);
  });

  it("prefere o _chat.txt a outro .txt", async () => {
    const r = await textoDoZip(zip([{ nome: "leia-me.txt", conteudo: "x".repeat(5000) }, { nome: "pasta/_chat.txt", conteudo: ANDROID }]));
    expect(r.ok && r.nome).toBe("_chat.txt");
  });

  it("diz o que houve quando não é .zip ou não tem conversa", async () => {
    expect(await textoDoZip(new TextEncoder().encode("isto é um texto qualquer"))).toEqual({ ok: false, erro: "Este arquivo não parece um .zip do WhatsApp." });
    expect(await textoDoZip(zip([{ nome: "foto.jpg", conteudo: new Uint8Array(10) }]))).toEqual({ ok: false, erro: "Não achei a conversa (.txt) dentro do .zip." });
  });
});
