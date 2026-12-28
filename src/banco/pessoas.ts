import "server-only";
import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ETAPAS_ATIVAS } from "@/motor/funil";
import { enderecoDaFoto } from "@/motor/foto";
import { emPaginas } from "./em-paginas";
import { bancoDoServidor } from "./servidor";
import type { Perfil } from "./sessao";
import type { Database } from "./tipos";

type Banco = SupabaseClient<Database>;

export type Pessoa = { id: string; nome: string; papel: Perfil["papel"]; whatsapp: string | null; ativo: boolean; foto: string | null };

const COLUNAS = "id, nome, papel, whatsapp, ativo, foto_em";

/** O time inteiro, ativos primeiro, com quantos clientes em andamento cada um tem. */
export async function carregarPessoas(banco: Banco): Promise<(Pessoa & { ativos: number })[]> {
  const [pessoas, clientes] = await Promise.all([
    banco.from("perfis").select(COLUNAS).order("ativo", { ascending: false }).order("nome"),
    emPaginas((de, ate) => banco.from("clientes").select("consultor_id").in("etapa", ETAPAS_ATIVAS).order("id").range(de, ate)),
  ]);
  if (pessoas.error) throw new Error("Não foi possível carregar o time.");
  const ativos = new Map<string, number>();
  for (const c of clientes) ativos.set(c.consultor_id, (ativos.get(c.consultor_id) ?? 0) + 1);
  return pessoas.data.map(({ foto_em, ...p }) => ({ ...p, foto: enderecoDaFoto(p.id, foto_em), papel: p.papel as Pessoa["papel"], ativos: ativos.get(p.id) ?? 0 }));
}

/** O e-mail mora no login, fora do alcance de quem usa. Só chamar depois de `exigirGestor`. */
export async function emailDe(id: string): Promise<string | null> {
  const { data } = await bancoDoServidor().auth.admin.getUserById(id);
  return data.user?.email ?? null;
}

/** O e-mail de cada um, pelo id. Só chamar depois de `exigirGestor`. */
export async function emailsDoTime(): Promise<Map<string, string>> {
  const { data, error } = await bancoDoServidor().auth.admin.listUsers({ perPage: 200 });
  if (error) throw new Error("Não foi possível carregar os acessos do time.");
  return new Map(data.users.flatMap((u) => (u.email ? [[u.id, u.email] as const] : [])));
}

/** Senha provisória legível: três blocos, sem letras que se confundem. */
export function senhaProvisoria(): string {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bloco = () => Array.from({ length: 4 }, () => letras[randomInt(letras.length)]).join("");
  return `${bloco()}-${bloco()}-${bloco()}`;
}
