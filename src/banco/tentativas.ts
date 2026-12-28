import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { entradaBloqueada, ipDoPedido, JANELA_DE_TENTATIVAS_MIN } from "@/motor/tentativas";
import { bancoDoServidor } from "./servidor";

const hash = (t: string) => createHash("sha256").update(t).digest("hex");

/** As chaves (hash do e-mail com o IP, e do IP) de quem está tentando entrar. */
export async function chavesDaTentativa(email: string): Promise<{ email: string; ip: string }> {
  const h = await headers();
  const ip = ipDoPedido(h.get("x-forwarded-for"), h.get("x-real-ip"));
  // E-mail junto com o IP: quem erra a senha de um acesso não tranca o mesmo acesso para os outros (os avaliadores dividem um).
  return { email: `email:${hash(`${email.trim().toLowerCase()}|${ip}`)}`, ip: `ip:${hash(ip)}` };
}

/** Bloqueado pelos erros recentes? Se o banco não responder, deixa tentar: o Supabase Auth ainda limita. */
export async function tentativaBloqueada(chaves: { email: string; ip: string }): Promise<boolean> {
  const banco = bancoDoServidor();
  const desde = new Date(Date.now() - JANELA_DE_TENTATIVAS_MIN * 60_000).toISOString();
  const contar = (chave: string) => banco.from("tentativas_de_entrada").select("id", { count: "exact", head: true }).eq("chave", chave).gte("em", desde);
  const [e, i] = await Promise.all([contar(chaves.email), contar(chaves.ip)]);
  if (e.error || i.error) return false;
  return entradaBloqueada(e.count ?? 0, i.count ?? 0);
}

/** Senha errada: conta para o e-mail e para o IP, e apaga o que passou de um dia. */
export async function anotarErro(chaves: { email: string; ip: string }): Promise<void> {
  const banco = bancoDoServidor();
  await banco.from("tentativas_de_entrada").insert([{ chave: chaves.email }, { chave: chaves.ip }]);
  await banco.from("tentativas_de_entrada").delete().lt("em", new Date(Date.now() - 86_400_000).toISOString());
}

/** Entrou: os erros daquele e-mail deixam de contar. */
export async function esquecerErros(chaves: { email: string }): Promise<void> {
  await bancoDoServidor().from("tentativas_de_entrada").delete().eq("chave", chaves.email);
}
