"use server";

import { revalidatePath } from "next/cache";
import { mudarFoto } from "@/banco/fotos";
import { bancoAvulso, bancoDoServidor, bancoDoUsuario } from "@/banco/servidor";
import { anotarErro, chavesDaTentativa, tentativaBloqueada } from "@/banco/tentativas";
import { exigirPerfil } from "@/banco/sessao";
import type { Retorno } from "@/componentes/formulario";
import { eContaDeDemonstracao, esquemaDadosDaPessoa, esquemaTrocaDeSenha, lerFormulario } from "@/motor/pessoa";

/** RN-35: cada um muda o próprio nome e WhatsApp. O banco não deixa mudar perfil, então vai pelo servidor, só na linha de quem pede. */
export async function salvarPerfil(_: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const lido = lerFormulario(esquemaDadosDaPessoa, dados);
  if (!lido.dados) return lido;
  const { nome, whatsapp } = lido.dados;
  const { error } = await bancoDoServidor().from("perfis").update({ nome, whatsapp }).eq("id", perfil.id);
  if (error) return { erro: "Não foi possível salvar agora. Tente de novo." };
  revalidatePath("/", "layout");
  return { ok: "Perfil salvo." };
}

/** RN-43: cada um muda a própria foto. Sem arquivo, tira a que tem. */
export async function mudarMinhaFoto(dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const r = await mudarFoto(perfil.id, dados);
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

/** RN-35: troca a senha depois de conferir a atual. As contas de demonstração ficam como estão. */
export async function trocarSenha(_: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  if (eContaDeDemonstracao(perfil.email)) return { erro: "A senha dos acessos de demonstração não muda." };
  const lido = lerFormulario(esquemaTrocaDeSenha, dados);
  if (!lido.dados) return lido;

  const chaves = await chavesDaTentativa(perfil.email);
  if (await tentativaBloqueada(chaves)) return { erro: "Muitas tentativas seguidas. Espere 15 minutos e tente de novo." };
  const avulso = bancoAvulso();
  const conferida = await avulso.auth.signInWithPassword({ email: perfil.email, password: lido.dados.atual });
  if (conferida.error) {
    if (conferida.error.status === 429) return { erro: "Muitas tentativas seguidas. Espere alguns minutos." };
    await anotarErro(chaves);
    return { erro: "A senha atual não confere.", campo: "atual" };
  }
  await avulso.auth.signOut({ scope: "local" });

  const banco = await bancoDoUsuario();
  const { error } = await banco.auth.updateUser({ password: lido.dados.nova });
  if (error) {
    if (error.code === "weak_password") return { erro: "Senha fraca. Misture letras e números.", campo: "nova" };
    console.error("Erro ao trocar a senha:", error.code);
    return { erro: "Não foi possível trocar a senha agora. Tente de novo." };
  }
  return { ok: "Senha trocada." };
}
