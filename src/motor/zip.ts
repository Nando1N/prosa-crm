/**
 * Tira o texto da conversa de dentro do .zip que o WhatsApp exporta.
 *
 * O iPhone sempre exporta em .zip (com `_chat.txt` dentro), e o Android
 * também, quando a conversa sai com mídia. A leitura acontece no navegador:
 * fotos e áudios do .zip nunca saem do aparelho, só o texto vai ao servidor.
 *
 * Usa só o que o navegador já tem (DecompressionStream), sem biblioteca.
 */

const ASSINATURA_FIM = 0x06054b50;
const ASSINATURA_CENTRAL = 0x02014b50;
const ASSINATURA_LOCAL = 0x04034b50;

export type ResultadoDoZip = { ok: true; nome: string; texto: string } | { ok: false; erro: string };

type Entrada = { nome: string; metodo: number; tamanho: number; tamanhoOriginal: number; inicio: number };

function acharFim(dados: DataView): number {
  // O fim do diretório fica nos últimos 22 bytes, mais um comentário de até 64 KB.
  const menor = Math.max(0, dados.byteLength - 22 - 0xffff);
  for (let i = dados.byteLength - 22; i >= menor; i--) {
    if (dados.getUint32(i, true) === ASSINATURA_FIM) return i;
  }
  return -1;
}

function listar(bytes: Uint8Array): Entrada[] | null {
  const dados = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dados.byteLength < 22) return null;
  const fim = acharFim(dados);
  if (fim < 0) return null;
  const total = dados.getUint16(fim + 10, true);
  let pos = dados.getUint32(fim + 16, true);
  const nomes = new TextDecoder("utf-8");
  const entradas: Entrada[] = [];
  for (let i = 0; i < total; i++) {
    if (pos + 46 > dados.byteLength || dados.getUint32(pos, true) !== ASSINATURA_CENTRAL) return null;
    const tamanhoNome = dados.getUint16(pos + 28, true);
    entradas.push({
      metodo: dados.getUint16(pos + 10, true),
      tamanho: dados.getUint32(pos + 20, true),
      tamanhoOriginal: dados.getUint32(pos + 24, true),
      inicio: dados.getUint32(pos + 42, true),
      nome: nomes.decode(bytes.subarray(pos + 46, pos + 46 + tamanhoNome)),
    });
    pos += 46 + tamanhoNome + dados.getUint16(pos + 30, true) + dados.getUint16(pos + 32, true);
  }
  return entradas;
}

/** O arquivo da conversa: `_chat.txt` (iPhone) ou "Conversa do WhatsApp com ….txt" (Android). */
function escolher(entradas: Entrada[]): Entrada | undefined {
  const textos = entradas.filter((e) => /\.txt$/i.test(e.nome) && !e.nome.startsWith("__MACOSX/"));
  return textos.find((e) => /(^|\/)_chat\.txt$/i.test(e.nome)) ?? textos.sort((a, b) => b.tamanhoOriginal - a.tamanhoOriginal)[0];
}

async function descomprimir(comprimido: Uint8Array): Promise<Uint8Array> {
  const copia = new Uint8Array(comprimido);
  const fluxo = new Blob([copia]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}

export async function textoDoZip(bytes: Uint8Array): Promise<ResultadoDoZip> {
  const entradas = listar(bytes);
  if (!entradas) return { ok: false, erro: "Este arquivo não parece um .zip do WhatsApp." };
  const entrada = escolher(entradas);
  if (!entrada) return { ok: false, erro: "Não achei a conversa (.txt) dentro do .zip." };

  const dados = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (entrada.inicio + 30 > dados.byteLength || dados.getUint32(entrada.inicio, true) !== ASSINATURA_LOCAL) {
    return { ok: false, erro: "O .zip está incompleto. Exporte a conversa de novo." };
  }
  const comeco = entrada.inicio + 30 + dados.getUint16(entrada.inicio + 26, true) + dados.getUint16(entrada.inicio + 28, true);
  const comprimido = bytes.subarray(comeco, comeco + entrada.tamanho);

  let conteudo: Uint8Array;
  try {
    if (entrada.metodo === 0) conteudo = comprimido;
    else if (entrada.metodo === 8) conteudo = await descomprimir(comprimido);
    else return { ok: false, erro: "Este .zip usa uma compressão que o Prosa não lê. Exporte a conversa sem mídia." };
  } catch {
    return { ok: false, erro: "O .zip está danificado. Exporte a conversa de novo." };
  }
  const nome = entrada.nome.split("/").pop() ?? entrada.nome;
  return { ok: true, nome, texto: new TextDecoder("utf-8").decode(conteudo).replace(/^\uFEFF/, "") };
}
