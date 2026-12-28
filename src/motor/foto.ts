/** RN-43: a foto de quem usa o Prosa. */

/** O navegador já manda reduzida. É o mesmo teto do cofre de fotos no banco. */
export const LIMITE_DA_FOTO = 400_000;
export const LADO_DA_FOTO = 384;
/** O navegador manda 384. A folga é para telas de alta densidade. */
export const LADO_MAXIMO_DA_FOTO = 1024;

const comeca = (b: Uint8Array, assinatura: number[], em = 0) => assinatura.every((n, i) => b[em + i] === n);

/** O tipo de verdade, pelos primeiros bytes: o nome e o tipo que o navegador diz não provam nada. */
export function tipoDaFoto(bytes: Uint8Array): "image/webp" | "image/jpeg" | "image/png" | null {
  if (comeca(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (comeca(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (comeca(bytes, [0x52, 0x49, 0x46, 0x46]) && comeca(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

type Pedaco = { tipo: string; em: number; fim: number };

/** Fora do vetor vale 0: quem chama já conferiu que cabe. */
const byte = (b: Uint8Array, i: number) => b[i] ?? 0;
const be16 = (b: Uint8Array, i: number) => byte(b, i) * 256 + byte(b, i + 1);
const be32 = (b: Uint8Array, i: number) => be16(b, i) * 65536 + be16(b, i + 2);
const le16 = (b: Uint8Array, i: number) => byte(b, i) + byte(b, i + 1) * 256;
const le24 = (b: Uint8Array, i: number) => le16(b, i) + byte(b, i + 2) * 65536;
const le32 = (b: Uint8Array, i: number) => le16(b, i) + le16(b, i + 2) * 65536;
const letras = (b: Uint8Array, i: number) => String.fromCharCode(byte(b, i), byte(b, i + 1), byte(b, i + 2), byte(b, i + 3));

/** Os chunks inteiros do PNG. Para no primeiro que não cabe no arquivo. */
function pedacosDoPng(b: Uint8Array): Pedaco[] {
  const lista: Pedaco[] = [];
  for (let i = 8; i + 8 <= b.length; ) {
    const em = i + 8;
    const fim = em + be32(b, i);
    if (fim > b.length) break;
    lista.push({ tipo: letras(b, i + 4), em, fim });
    i = fim + 4; // pula o CRC
  }
  return lista;
}

/** Os segmentos inteiros do JPEG antes da imagem em si (SOS). O tipo é o byte da marca. */
function pedacosDoJpeg(b: Uint8Array): (Omit<Pedaco, "tipo"> & { marca: number })[] {
  const lista: { marca: number; em: number; fim: number }[] = [];
  for (let i = 2; i + 4 <= b.length; ) {
    if (b[i] !== 0xff) break;
    const marca = byte(b, i + 1);
    if (marca === 0xff) {
      i++; // enchimento
      continue;
    }
    if (marca === 0xda || marca === 0xd9) break;
    if (marca === 0x01 || (marca >= 0xd0 && marca <= 0xd8)) {
      i += 2; // marca sem tamanho
      continue;
    }
    const tamanho = be16(b, i + 2);
    const fim = i + 2 + tamanho;
    if (tamanho < 2 || fim > b.length) break;
    lista.push({ marca, em: i + 4, fim });
    i = fim;
  }
  return lista;
}

/** Os chunks inteiros do WebP, depois do cabeçalho RIFF. */
function pedacosDoWebp(b: Uint8Array): Pedaco[] {
  const lista: Pedaco[] = [];
  for (let i = 12; i + 8 <= b.length; ) {
    const tamanho = le32(b, i + 4);
    const em = i + 8;
    const fim = em + tamanho;
    if (fim > b.length) break;
    lista.push({ tipo: letras(b, i), em, fim });
    i = fim + (tamanho % 2); // chunk de tamanho ímpar tem um byte de sobra
  }
  return lista;
}

/** SOF0 a SOF15 trazem o tamanho. DHT, JPG e DAC ficam na mesma faixa e não trazem. */
const ehSof = (marca: number) => marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc;

function medidas(b: Uint8Array): { largura: number; altura: number } | null {
  const tipo = tipoDaFoto(b);
  if (tipo === "image/png") {
    const [ihdr] = pedacosDoPng(b);
    if (!ihdr || ihdr.tipo !== "IHDR" || ihdr.fim - ihdr.em < 8) return null;
    return { largura: be32(b, ihdr.em), altura: be32(b, ihdr.em + 4) };
  }
  if (tipo === "image/jpeg") {
    const sof = pedacosDoJpeg(b).find((p) => ehSof(p.marca));
    if (!sof || sof.fim - sof.em < 5) return null;
    return { largura: be16(b, sof.em + 3), altura: be16(b, sof.em + 1) };
  }
  if (tipo === "image/webp") {
    const [p] = pedacosDoWebp(b);
    if (!p) return null;
    const cabe = p.fim - p.em;
    if (p.tipo === "VP8X" && cabe >= 10) return { largura: le24(b, p.em + 4) + 1, altura: le24(b, p.em + 7) + 1 };
    if (p.tipo === "VP8L" && cabe >= 5 && b[p.em] === 0x2f) {
      // 14 bits de largura e 14 de altura, colados, cada um com 1 a menos
      const bits = le32(b, p.em + 1);
      return { largura: (bits % 16384) + 1, altura: (Math.floor(bits / 16384) % 16384) + 1 };
    }
    if (p.tipo === "VP8 " && cabe >= 10 && comeca(b, [0x9d, 0x01, 0x2a], p.em + 3)) {
      return { largura: le16(b, p.em + 6) % 16384, altura: le16(b, p.em + 8) % 16384 };
    }
  }
  return null;
}

/** O tamanho da imagem, lido do cabeçalho. Null se o arquivo está cortado ou malformado. */
export function dimensoesDaFoto(bytes: Uint8Array): { largura: number; altura: number } | null {
  const m = medidas(bytes);
  return m && m.largura > 0 && m.altura > 0 ? m : null;
}

/** Tem EXIF: é onde o aparelho guarda o local e o modelo. O navegador tira ao reduzir a foto. */
export function temDadosExtras(bytes: Uint8Array): boolean {
  const tipo = tipoDaFoto(bytes);
  if (tipo === "image/png") return pedacosDoPng(bytes).some((p) => p.tipo === "eXIf");
  if (tipo === "image/webp") return pedacosDoWebp(bytes).some((p) => p.tipo === "EXIF");
  if (tipo === "image/jpeg") {
    return pedacosDoJpeg(bytes).some((p) => p.marca === 0xe1 && p.fim - p.em >= 4 && letras(bytes, p.em) === "Exif");
  }
  return false;
}

/** O endereço da foto, ou null sem foto. Muda a cada troca, então o navegador pode guardar a cópia. */
export const enderecoDaFoto = (id: string, em: string | null | undefined) => (em ? `/foto/${id}?v=${Date.parse(em)}` : null);

export type Recorte = { zoom: number; x: number; y: number };

/**
 * O quadrado da imagem que cabe no círculo. `x` e `y` vão de -1 a 1: quanto o meio
 * andou do centro até a borda. Nunca sai da imagem.
 */
export function areaDoRecorte(largura: number, altura: number, { zoom, x, y }: Recorte) {
  const lado = Math.min(largura, altura) / Math.max(1, zoom);
  const dentro = (n: number) => Math.max(-1, Math.min(1, n));
  return { lado, x: ((largura - lado) / 2) * (1 + dentro(x)), y: ((altura - lado) / 2) * (1 + dentro(y)) };
}
