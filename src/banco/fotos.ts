import "server-only";
import { dimensoesDaFoto, LADO_MAXIMO_DA_FOTO, LIMITE_DA_FOTO, temDadosExtras, tipoDaFoto } from "@/motor/foto";
import { bancoDoServidor } from "./servidor";

const COFRE = "fotos";

/** RN-43: guarda ou tira a foto. Só chamar depois de conferir quem pede: o cofre só aceita o servidor. */
export async function mudarFoto(id: string, dados: FormData): Promise<{ erro?: string; ok?: string }> {
  const servidor = bancoDoServidor();
  const foto = dados.get("foto");
  const falhou = { erro: "Não foi possível salvar a foto agora. Tente de novo." };

  if (!(foto instanceof File) || foto.size === 0) {
    const { error } = await servidor.from("perfis").update({ foto_em: null }).eq("id", id);
    if (error) return falhou;
    await servidor.storage.from(COFRE).remove([id]);
    return { ok: "Foto tirada." };
  }
  if (foto.size > LIMITE_DA_FOTO) return { erro: "Foto grande demais. Escolha outra." };
  const bytes = new Uint8Array(await foto.arrayBuffer());
  const tipo = tipoDaFoto(bytes);
  if (!tipo) return { erro: "Este arquivo não é uma foto JPG, PNG ou WebP." };
  // O navegador já manda pequena e sem EXIF. Quem chega diferente não passou pelo botão de foto.
  const dimensoes = dimensoesDaFoto(bytes);
  if (!dimensoes) return { erro: "Não consegui ler esta foto. Escolha outra." };
  if (dimensoes.largura > LADO_MAXIMO_DA_FOTO || dimensoes.altura > LADO_MAXIMO_DA_FOTO) {
    return { erro: "Foto grande demais. Escolha outra." };
  }
  if (temDadosExtras(bytes)) {
    return { erro: "Esta foto traz dados do aparelho. Escolha pelo botão de foto, que tira esses dados." };
  }

  const { error } = await servidor.storage.from(COFRE).upload(id, bytes, { contentType: tipo, upsert: true });
  if (error) {
    console.error("Erro ao guardar a foto:", error.name);
    return falhou;
  }
  const perfil = await servidor.from("perfis").update({ foto_em: new Date().toISOString() }).eq("id", id);
  return perfil.error ? falhou : { ok: "Foto salva." };
}

export async function lerFoto(id: string): Promise<Blob | null> {
  const { data } = await bancoDoServidor().storage.from(COFRE).download(id);
  return data;
}
