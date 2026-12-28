import { describe, expect, it } from "vitest";
import { areaDoRecorte, dimensoesDaFoto, enderecoDaFoto, LADO_MAXIMO_DA_FOTO, temDadosExtras, tipoDaFoto } from "./foto";

const txt = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be = (n: number, bytes: number) => Array.from({ length: bytes }, (_, i) => (n >>> (8 * (bytes - 1 - i))) & 0xff);
const le = (n: number, bytes: number) => be(n, bytes).reverse();

/** PNG: assinatura e chunks de tamanho + tipo + dados + CRC (que ninguém confere aqui). */
const chunkPng = (tipo: string, dados: number[]) => [...be(dados.length, 4), ...txt(tipo), ...dados, 0, 0, 0, 0];
const png = (...chunks: number[][]) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunks.flat()]);
const ihdr = (largura: number, altura: number) => chunkPng("IHDR", [...be(largura, 4), ...be(altura, 4), 8, 6, 0, 0, 0]);

/** JPEG: SOI e segmentos de marca + tamanho (que conta os próprios 2 bytes) + dados. */
const segmento = (marca: number, dados: number[]) => [0xff, marca, ...be(dados.length + 2, 2), ...dados];
const jpeg = (...segmentos: number[][]) => new Uint8Array([0xff, 0xd8, ...segmentos.flat(), 0xff, 0xda]);
const sof = (marca: number, largura: number, altura: number) => segmento(marca, [8, ...be(altura, 2), ...be(largura, 2), 3]);
const jfif = segmento(0xe0, txt("JFIF\0"));

/** WebP: RIFF + tamanho + WEBP e chunks de tipo + tamanho + dados (com sobra se for ímpar). */
const chunkWebp = (tipo: string, dados: number[]) => [...txt(tipo), ...le(dados.length, 4), ...dados, ...(dados.length % 2 ? [0] : [])];
const webp = (...chunks: number[][]) => new Uint8Array([...txt("RIFF"), ...le(chunks.flat().length + 4, 4), ...txt("WEBP"), ...chunks.flat()]);
const vp8 = (largura: number, altura: number) => chunkWebp("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, ...le(largura, 2), ...le(altura, 2)]);
const vp8l = (largura: number, altura: number) => chunkWebp("VP8L", [0x2f, ...le((largura - 1) + (altura - 1) * 16384, 4)]);
const vp8x = (largura: number, altura: number) => chunkWebp("VP8X", [0x08, 0, 0, 0, ...le(largura - 1, 3), ...le(altura - 1, 3)]);

describe("RN-43 · Foto da pessoa", () => {
  it("reconhece a imagem pelos bytes, e recusa o que só tem nome de imagem", () => {
    expect(tipoDaFoto(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(tipoDaFoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(tipoDaFoto(new TextEncoder().encode("RIFF0000WEBPVP8 "))).toBe("image/webp");
    expect(tipoDaFoto(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(tipoDaFoto(new Uint8Array())).toBeNull();
  });

  it("o endereço muda quando a foto muda", () => {
    expect(enderecoDaFoto("a", null)).toBeNull();
    expect(enderecoDaFoto("a", "2026-12-28T12:00:00Z")).not.toBe(enderecoDaFoto("a", "2026-12-28T12:00:01Z"));
  });

  it("o recorte começa no meio e nunca sai da imagem", () => {
    expect(areaDoRecorte(400, 200, { zoom: 1, x: 0, y: 0 })).toEqual({ lado: 200, x: 100, y: 0 });
    expect(areaDoRecorte(400, 200, { zoom: 2, x: 5, y: -5 })).toEqual({ lado: 100, x: 300, y: 0 });
  });

  it("lê o tamanho do PNG no IHDR", () => {
    expect(dimensoesDaFoto(png(ihdr(384, 200)))).toEqual({ largura: 384, altura: 200 });
    expect(dimensoesDaFoto(png(ihdr(70000, 3)))).toEqual({ largura: 70000, altura: 3 });
    expect(dimensoesDaFoto(png(chunkPng("tEXt", [1, 2, 3, 4, 5, 6, 7, 8]), ihdr(10, 10)))).toBeNull();
    expect(dimensoesDaFoto(png(ihdr(0, 10)))).toBeNull();
  });

  it("lê o tamanho do JPEG no primeiro SOF, pulando o que vem antes", () => {
    expect(dimensoesDaFoto(jpeg(jfif, sof(0xc0, 384, 200)))).toEqual({ largura: 384, altura: 200 });
    // progressivo (SOF2), com uma tabela DHT antes cujos bytes parecem um tamanho
    const dht = segmento(0xc4, [8, ...be(999, 2), ...be(999, 2), 3]);
    expect(dimensoesDaFoto(jpeg(jfif, dht, sof(0xc2, 1024, 768)))).toEqual({ largura: 1024, altura: 768 });
    expect(dimensoesDaFoto(jpeg(jfif, [0xff], sof(0xc0, 5, 6)))).toEqual({ largura: 5, altura: 6 });
    expect(dimensoesDaFoto(jpeg(jfif))).toBeNull();
    expect(dimensoesDaFoto(jpeg(jfif, [0x00, 0x00], sof(0xc0, 5, 6)))).toBeNull();
  });

  it("lê o tamanho do WebP nos três jeitos de guardar", () => {
    expect(dimensoesDaFoto(webp(vp8(384, 200)))).toEqual({ largura: 384, altura: 200 });
    expect(dimensoesDaFoto(webp(vp8l(384, 200)))).toEqual({ largura: 384, altura: 200 });
    expect(dimensoesDaFoto(webp(vp8l(16384, 16384)))).toEqual({ largura: 16384, altura: 16384 });
    expect(dimensoesDaFoto(webp(vp8x(2000, 1500), vp8(2000, 1500)))).toEqual({ largura: 2000, altura: 1500 });
    expect(dimensoesDaFoto(webp(chunkWebp("ABCD", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])))).toBeNull();
    expect(dimensoesDaFoto(webp(chunkWebp("VP8 ", [0, 0, 0, 1, 2, 3, 4, 0, 4, 0])))).toBeNull();
  });

  it("arquivo cortado em qualquer ponto devolve null, sem estourar", () => {
    const inteiros: [Uint8Array, number][] = [
      [png(ihdr(384, 200)), 4],
      [jpeg(jfif, sof(0xc0, 384, 200)), 2],
      [webp(vp8(384, 200)), 0],
      [webp(vp8l(384, 200)), 1],
      [webp(vp8x(384, 200)), 0],
    ];
    for (const [inteiro, sobra] of inteiros) {
      expect(dimensoesDaFoto(inteiro)).not.toBeNull();
      // o CRC do PNG, o SOS do JPEG e a sobra do chunk ímpar vêm depois do cabeçalho: sem eles ainda se lê
      for (let corte = 0; corte < inteiro.length - sobra; corte++) {
        expect(dimensoesDaFoto(inteiro.slice(0, corte))).toBeNull();
        expect(temDadosExtras(inteiro.slice(0, corte))).toBe(false);
      }
    }
    // tamanho de chunk mentiroso, apontando para muito além do arquivo
    expect(dimensoesDaFoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xff, 0xff, 0xff, ...txt("IHDR"), 0, 0, 0, 9, 0, 0, 0, 9]))).toBeNull();
    expect(dimensoesDaFoto(new Uint8Array([...txt("RIFF"), 0, 0, 0, 0, ...txt("WEBP"), ...txt("VP8X"), 0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0, 9, 0, 0, 9, 0, 0]))).toBeNull();
    expect(dimensoesDaFoto(new TextEncoder().encode("<svg width=1 height=1>"))).toBeNull();
    expect(dimensoesDaFoto(new Uint8Array())).toBeNull();
  });

  it("acha o EXIF nos três formatos, e só ele", () => {
    const exif = segmento(0xe1, txt("Exif\0\0MM"));
    expect(temDadosExtras(jpeg(jfif, exif, sof(0xc0, 384, 200)))).toBe(true);
    expect(temDadosExtras(jpeg(jfif, sof(0xc0, 384, 200)))).toBe(false);
    // APP1 também carrega XMP, que não é EXIF
    expect(temDadosExtras(jpeg(segmento(0xe1, txt("http://ns.adobe.com/xap/1.0/\0")), sof(0xc0, 384, 200)))).toBe(false);

    expect(temDadosExtras(png(ihdr(384, 200), chunkPng("eXIf", txt("MM\0*"))))).toBe(true);
    expect(temDadosExtras(png(ihdr(384, 200), chunkPng("IDAT", txt("eXIf"))))).toBe(false);

    expect(temDadosExtras(webp(vp8x(384, 200), vp8(384, 200), chunkWebp("EXIF", txt("MM\0*1"))))).toBe(true);
    expect(temDadosExtras(webp(vp8x(384, 200), chunkWebp("ICCP", [1, 2, 3]), chunkWebp("EXIF", txt("MM"))))).toBe(true);
    expect(temDadosExtras(webp(vp8(384, 200)))).toBe(false);
    expect(temDadosExtras(new TextEncoder().encode("Exif eXIf EXIF"))).toBe(false);
  });

  it("o teto do servidor dá folga sobre o que o navegador manda", () => {
    expect(LADO_MAXIMO_DA_FOTO).toBe(1024);
  });
});
