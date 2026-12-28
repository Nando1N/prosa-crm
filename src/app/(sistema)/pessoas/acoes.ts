"use server";

import { revalidatePath } from "next/cache";
import { mudarFoto } from "@/banco/fotos";
import { emailDe, senhaProvisoria } from "@/banco/pessoas";
import { bancoDoServidor, bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import type { Retorno } from "@/componentes/formulario";
import { ETAPAS_ATIVAS } from "@/motor/funil";
import { eContaDeDemonstracao, esquemaDadosDaPessoa, esquemaPessoaNova, esquemaSenhaDada, lerFormulario } from "@/motor/pessoa";

/** O link é público: um teto evita que alguém encha o banco de contas. */
const MAXIMO_DE_PESSOAS = 30;

const SENHA_FRACA = { erro: "Senha fraca. Misture letras e números.", campo: "senha" };

export type RetornoPessoa = (NonNullable<Retorno> & { senha?: string; email?: string }) | null;

/** RN-03: só o gestor cria acesso, e pelo servidor, porque o banco não deixa ninguém criar perfil. */
export async function criarConsultor(_: RetornoPessoa, dados: FormData): Promise<RetornoPessoa> {
  await exigirGestor();
  const lido = lerFormulario(esquemaPessoaNova, dados);
  if (!lido.dados) return lido;
  const { nome, email, whatsapp } = lido.dados;

  const servidor = bancoDoServidor();
  const { count } = await servidor.from("perfis").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAXIMO_DE_PESSOAS) return { erro: `O time já tem ${MAXIMO_DE_PESSOAS} pessoas, o limite desta demonstração.` };

  const senha = lido.dados.senha || senhaProvisoria();
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) {
    if (error?.code === "weak_password") return SENHA_FRACA;
    if (error?.code === "email_exists" || error?.status === 422) return { erro: "Já existe um acesso com este e-mail.", campo: "email" };
    console.error("Erro ao criar acesso:", error?.message);
    return { erro: "Não foi possível criar o acesso agora. Tente de novo." };
  }
  const perfil = await servidor.from("perfis").insert({ id: data.user.id, nome, papel: "consultor", whatsapp });
  if (perfil.error) {
    await servidor.auth.admin.deleteUser(data.user.id);
    console.error("Erro ao criar perfil:", perfil.error.message);
    return { erro: "Não foi possível criar o acesso agora. Tente de novo." };
  }
  revalidatePath("/", "layout");
  return { ok: `${nome} já pode entrar.`, senha, email };
}

/** RN-03: desativar corta o acesso na hora (o banco confere em toda leitura). Reativar devolve. */
export async function mudarAcesso(id: string, ativo: boolean): Promise<Retorno> {
  const gestor = await exigirGestor();
  if (id === gestor.id) return { erro: "Você não pode desativar o próprio acesso." };

  const email = await emailDe(id);
  if (!email) return { erro: "Pessoa não encontrada." };
  if (!ativo && eContaDeDemonstracao(email)) {
    return { erro: "Este é um acesso de demonstração da entrega e fica sempre ativo." };
  }
  const { data, error } = await bancoDoServidor().from("perfis").update({ ativo }).eq("id", id).select("id");
  if (error || !data?.length) return { erro: "Não foi possível mudar o acesso agora." };
  revalidatePath("/", "layout");
  return { ok: ativo ? "Acesso devolvido." : "Acesso desativado. Os clientes continuam na carteira até você passar para outra pessoa." };
}

/** RN-35: o gestor corrige o nome e o WhatsApp de alguém do time. */
export async function salvarPessoa(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const lido = lerFormulario(esquemaDadosDaPessoa, dados);
  if (!lido.dados) return lido;
  const { nome, whatsapp } = lido.dados;
  const { data, error } = await bancoDoServidor().from("perfis").update({ nome, whatsapp }).eq("id", id).select("id");
  if (error) return { erro: "Não foi possível salvar agora. Tente de novo." };
  if (!data.length) return { erro: "Pessoa não encontrada." };
  revalidatePath("/", "layout");
  return { ok: "Dados salvos." };
}

/** RN-35: o gestor escolhe a senha nova, ou deixa em branco para o Prosa criar. A própria se troca no Perfil, conferindo a atual. */
export async function definirSenha(id: string, _: RetornoPessoa, dados: FormData): Promise<RetornoPessoa> {
  const gestor = await exigirGestor();
  if (id === gestor.id) return { erro: "A sua senha você troca em Meu perfil." };
  const email = await emailDe(id);
  if (!email) return { erro: "Pessoa não encontrada." };
  if (eContaDeDemonstracao(email)) return { erro: "A senha dos acessos de demonstração não muda." };
  const lido = lerFormulario(esquemaSenhaDada, dados);
  if (!lido.dados) return lido;
  const senha = lido.dados.senha || senhaProvisoria();
  const { error } = await bancoDoServidor().auth.admin.updateUserById(id, { password: senha });
  if (error) {
    if (error.code === "weak_password") return SENHA_FRACA;
    console.error("Erro ao trocar a senha:", error.code);
    return { erro: "Não foi possível trocar a senha agora. Tente de novo." };
  }
  // Quem estava dentro com a senha antiga sai: o app recusa o acesso aberto antes desta hora.
  const encerrar = await (await bancoDoUsuario()).rpc("encerrar_sessoes", { p_pessoa: id });
  if (encerrar.error) {
    console.error("Erro ao encerrar as sessões:", encerrar.error.code);
    return { ok: "Senha nova pronta. Não consegui tirar quem já estava dentro: para cortar agora, desative o acesso.", senha, email };
  }
  return { ok: "Senha nova pronta. Quem estava dentro com a antiga precisa entrar de novo.", senha, email };
}

/** RN-43: o gestor muda ou tira a foto de alguém do time. */
export async function mudarFotoDe(id: string, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const { data } = await (await bancoDoUsuario()).from("perfis").select("id").eq("id", id).maybeSingle();
  if (!data) return { erro: "Pessoa não encontrada." };
  const r = await mudarFoto(id, dados);
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

/** RN-02: passa todos os clientes em andamento para outro consultor. O gatilho registra cada um no histórico. */
export async function passarCarteira(de: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const para = String(dados.get("para") ?? "");
  const banco = await bancoDoUsuario();
  const { data: destino } = await banco.from("perfis").select("id, nome, ativo, papel").eq("id", para).maybeSingle();
  if (!destino?.ativo || destino.papel !== "consultor" || para === de) return { erro: "Escolha um consultor ativo.", campo: "para" };
  const { data, error } = await banco.from("clientes").update({ consultor_id: para }).eq("consultor_id", de).in("etapa", ETAPAS_ATIVAS).select("id");
  if (error) return { erro: "Não foi possível passar a carteira agora. Tente de novo." };
  revalidatePath("/", "layout");
  return data.length ? { ok: `${data.length} ${data.length === 1 ? "cliente passou" : "clientes passaram"} para ${destino.nome}.` } : { erro: "Não há clientes em andamento para passar." };
}
