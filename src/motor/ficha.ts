import { z } from "zod";
import { telefoneOpcional, textoOpcional } from "./campos";
import { eDiaValido } from "./datas";
import { ETAPAS, MOTIVOS_PERDA, TEMPERATURAS } from "./funil";

/**
 * O que o consultor digita na ficha, conferido antes de ir para o banco.
 * As mensagens de erro são as que a tela mostra.
 */

const lista = z
  .string()
  .transform((t) =>
    t
      .split(/[\n;]/)
      .map((i) => i.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.string().max(120, "Cada item com no máximo 120 caracteres.")).max(8, "No máximo 8 itens."));

export const esquemaFicha = z.object({
  nome: z.string().trim().min(1, "Diga o nome do cliente.").max(80, "Use no máximo 80 caracteres."),
  telefone: telefoneOpcional,
  cidade: textoOpcional(80),
  uf: z
    .string()
    .trim()
    .toUpperCase()
    .refine((t) => t === "" || /^[A-Z]{2}$/.test(t), "Use a sigla do estado, como SP.")
    .transform((t) => (t === "" ? null : t)),
  veiculo_marca: textoOpcional(80),
  veiculo_modelo: textoOpcional(80),
  veiculo_ano: z
    .string()
    .trim()
    .refine((t) => t === "" || (/^\d{4}$/.test(t) && Number(t) >= 1950 && Number(t) <= 2100), "Ano com 4 dígitos, como 2019.")
    .transform((t) => (t === "" ? null : Number(t))),
  temperatura: z.enum(TEMPERATURAS, { message: "Escolha quente, morno ou frio." }),
  proximo_passo: textoOpcional(160),
  proximo_contato_em: z
    .string()
    .trim()
    .refine((t) => t === "" || eDiaValido(t), "Data inválida.")
    .transform((t) => (t === "" ? null : t)),
  objecoes: lista,
  interesses: lista,
});

export type FichaDigitada = z.infer<typeof esquemaFicha>;
export type CampoDaFicha = keyof FichaDigitada;

export const CAMPOS_DA_FICHA = Object.keys(esquemaFicha.shape) as CampoDaFicha[];

/** O cadastro em passos: o que se preenche em cada um. O último passo, a revisão, não tem campo. */
export const PASSOS_DO_CADASTRO = [
  { id: "dados", campos: ["nome", "telefone", "cidade", "uf"] },
  { id: "veiculo", campos: ["veiculo_marca", "veiculo_modelo", "veiculo_ano"] },
  { id: "relacionamento", campos: ["temperatura", "proximo_passo", "proximo_contato_em", "objecoes", "interesses"] },
  { id: "revisao", campos: [] },
] as const satisfies readonly { id: string; campos: readonly CampoDaFicha[] }[];

/** O passo onde o campo está. Campo que não é da ficha cai no primeiro. */
export const passoDoCampo = (campo: string) => Math.max(0, PASSOS_DO_CADASTRO.findIndex((p) => (p.campos as readonly string[]).includes(campo)));

/** O primeiro erro nos passos antes de `ate`, com o campo. Null quando está tudo certo. */
export function erroAntesDoPasso(valores: Record<string, string>, ate: number) {
  const campos = PASSOS_DO_CADASTRO.slice(0, ate).flatMap((p) => p.campos as readonly CampoDaFicha[]);
  const lido = esquemaFicha.safeParse(valores);
  const problema = lido.success ? undefined : lido.error.issues.find((i) => campos.includes(i.path[0] as CampoDaFicha));
  return problema ? { erro: problema.message, campo: String(problema.path[0]) } : null;
}

export const esquemaEtapa = z
  .object({
    etapa: z.enum(ETAPAS, { message: "Etapa inválida." }),
    motivo_perda: z.enum(MOTIVOS_PERDA).nullable(),
    motivo_perda_texto: textoOpcional(200),
  })
  .superRefine((v, ctx) => {
    // RN-06: perdido exige motivo, e "outro" exige texto.
    if (v.etapa === "perdido" && !v.motivo_perda) ctx.addIssue({ code: "custom", path: ["motivo_perda"], message: "Escolha o motivo da perda." });
    if (v.etapa === "perdido" && v.motivo_perda === "outro" && !v.motivo_perda_texto) {
      ctx.addIssue({ code: "custom", path: ["motivo_perda_texto"], message: "Conte em poucas palavras o motivo." });
    }
  });

/** O primeiro erro, com o campo, no formato que o formulário entende. */
export function primeiroErro(erro: z.ZodError): { erro: string; campo?: string } {
  const problema = erro.issues[0];
  return { erro: problema?.message ?? "Confira os campos.", campo: problema?.path[0]?.toString() };
}

/** Lê os campos de um FormData para um objeto de textos. */
export function lerFormulario(dados: FormData, campos: readonly string[]): Record<string, string> {
  return Object.fromEntries(campos.map((c) => [c, String(dados.get(c) ?? "")]));
}
