/** RN-43: a foto de quem usa o Prosa. */

/** O navegador já manda reduzida. É o mesmo teto do cofre de fotos no banco. */
export const LIMITE_DA_FOTO = 400_000;
export const LADO_DA_FOTO = 384;

const comeca = (b: Uint8Array, assinatura: number[], em = 0) => assinatura.every((n, i) => b[em + i] === n);

/** O tipo de verdade, pelos primeiros bytes: o nome e o tipo que o navegador diz não provam nada. */
export function tipoDaFoto(bytes: Uint8Array): "image/webp" | "image/jpeg" | "image/png" | null {
  if (comeca(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (comeca(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (comeca(bytes, [0x52, 0x49, 0x46, 0x46]) && comeca(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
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
