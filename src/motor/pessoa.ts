import { z } from "zod";
import { telefoneOpcional } from "./campos";

/** RN-35: quem usa o Prosa: os dados da pessoa, a senha e as contas que não mudam. */

/** Os acessos que vão na entrega do teste. Ninguém os desativa nem troca a senha: todo avaliador precisa conseguir entrar. */
const CONTAS_DE_DEMONSTRACAO = new Set(["helena.gestora@prosa.test", "rafael.consultor@prosa.test"]);
export const eContaDeDemonstracao = (email: string | null | undefined) => CONTAS_DE_DEMONSTRACAO.has((email ?? "").toLowerCase());

export const esquemaDadosDaPessoa = z.object({
  nome: z.string().trim().min(2, "Escreva o nome.").max(80, "Use no máximo 80 caracteres."),
  whatsapp: telefoneOpcional,
});

export const MINIMO_DA_SENHA = 8;
// 72 é o limite do bcrypt, que o Supabase usa.
const senhaNova = z.string().min(MINIMO_DA_SENHA, `Use pelo menos ${MINIMO_DA_SENHA} caracteres.`).max(72, "Use no máximo 72 caracteres.");
/** A senha que o gestor dá a alguém. Vazia, o Prosa cria uma. */
const senhaOuVazia = z.union([z.literal(""), senhaNova], { error: `Use de ${MINIMO_DA_SENHA} a 72 caracteres.` });

export const esquemaSenhaDada = z.object({ senha: senhaOuVazia });

export const esquemaPessoaNova = esquemaDadosDaPessoa.extend({
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(120),
  senha: senhaOuVazia,
});

export const esquemaTrocaDeSenha = z
  .object({
    atual: z.string().min(1, "Escreva a senha atual."),
    nova: senhaNova,
    repetida: z.string(),
  })
  .refine((s) => s.nova === s.repetida, { message: "As duas senhas novas estão diferentes.", path: ["repetida"] })
  .refine((s) => s.nova !== s.atual, { message: "A senha nova precisa ser diferente da atual.", path: ["nova"] });

type Lido<T> = { dados: T; erro?: undefined } | { dados?: undefined; erro: string; campo: string };

/** Lê um formulário com um esquema; no erro, devolve a frase e o campo, do jeito que a tela mostra. */
export function lerFormulario<T>(esquema: z.ZodType<T>, dados: FormData): Lido<T> {
  const lido = esquema.safeParse(Object.fromEntries([...dados].map(([k, v]) => [k, typeof v === "string" ? v : ""])));
  if (lido.success) return { dados: lido.data };
  const problema = lido.error.issues[0];
  return { erro: problema?.message ?? "Confira os campos.", campo: String(problema?.path[0] ?? "") };
}

/**
 * RN-35: o acesso aberto antes de o gestor trocar a senha não vale mais.
 * `abertoEm` é a hora em que o acesso foi emitido (segundos, como vem no login).
 */
export function acessoAindaVale(abertoEm: number | undefined, senhaTrocadaEm: string | null | undefined): boolean {
  if (!senhaTrocadaEm) return true;
  const troca = Date.parse(senhaTrocadaEm);
  if (Number.isNaN(troca)) return true;
  return abertoEm !== undefined && abertoEm * 1000 >= troca;
}
