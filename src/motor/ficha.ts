import { z } from "zod";
import { telefoneOpcional, textoOpcional } from "./campos";
import { eDiaValido } from "./datas";
import { ETAPAS, MOTIVOS_PERDA, TEMPERATURAS } from "./funil";
import { normalizarPlaca } from "./placa";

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

/** RN-41: de onde o cliente veio. */
export const ORIGENS = ["whatsapp", "indicacao", "instagram", "facebook", "google", "site", "evento", "outro"] as const;
export type Origem = (typeof ORIGENS)[number];
export const ROTULO_ORIGEM: Record<Origem, string> = { whatsapp: "WhatsApp", indicacao: "Indicação", instagram: "Instagram", facebook: "Facebook", google: "Google", site: "Site", evento: "Evento", outro: "Outro" };

/** Para que o veículo é usado: muda a proteção. */
export const USOS = ["particular", "aplicativo", "trabalho"] as const;
export type Uso = (typeof USOS)[number];
export const ROTULO_USO: Record<Uso, string> = { particular: "Particular", aplicativo: "Aplicativo", trabalho: "Trabalho" };

const umDe = <T extends string>(opcoes: readonly T[], erro: string) =>
  z
    .string()
    .trim()
    .refine((t) => t === "" || (opcoes as readonly string[]).includes(t), erro)
    .transform((t) => (t === "" ? null : (t as T)));

const placa = z
  .string()
  .trim()
  .transform((t, ctx) => {
    if (t === "") return null;
    const normal = normalizarPlaca(t);
    if (normal) return normal;
    ctx.addIssue({ code: "custom", message: "Placa inválida. Use ABC-1234 ou ABC1D23." });
    return z.NEVER;
  });

export const esquemaFicha = z.object({
  nome: z.string().trim().min(1, "Diga o nome do cliente.").max(80, "Use no máximo 80 caracteres."),
  telefone: telefoneOpcional,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, "Use no máximo 120 caracteres.")
    .refine((t) => t === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t), "E-mail inválido. Confira o @ e o final, como .com.")
    .transform((t) => (t === "" ? null : t)),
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
  veiculo_placa: placa,
  veiculo_cor: textoOpcional(30),
  veiculo_uso: umDe(USOS, "Escolha o uso do veículo."),
  origem: umDe(ORIGENS, "Escolha de onde o cliente veio."),
  temperatura: z.enum(TEMPERATURAS, { message: "Escolha quente, morno ou frio." }),
  proximo_passo: textoOpcional(160),
  proximo_contato_em: z
    .string()
    .trim()
    .refine((t) => t === "" || eDiaValido(t), "Data inválida.")
    .transform((t) => (t === "" ? null : t)),
  proximo_contato_hora: z
    .string()
    .trim()
    .refine((t) => t === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(t), "Hora inválida.")
    .transform((t) => (t === "" ? null : t)),
  observacoes: textoOpcional(1000),
  objecoes: lista,
  interesses: lista,
});

export type FichaDigitada = z.infer<typeof esquemaFicha>;
export type CampoDaFicha = keyof FichaDigitada;

export const CAMPOS_DA_FICHA = Object.keys(esquemaFicha.shape) as CampoDaFicha[];

/** RN-41: a ficha se edita por partes, e cada parte se salva sozinha. */
export const GRUPOS_DA_FICHA = {
  contato: ["nome", "telefone", "email", "cidade", "uf", "origem"],
  veiculo: ["veiculo_marca", "veiculo_modelo", "veiculo_ano", "veiculo_placa", "veiculo_cor", "veiculo_uso"],
  negocio: ["temperatura", "objecoes", "interesses", "observacoes"],
  retorno: ["proximo_passo", "proximo_contato_em", "proximo_contato_hora"],
} as const satisfies Record<string, readonly CampoDaFicha[]>;
export type GrupoDaFicha = keyof typeof GRUPOS_DA_FICHA;

/** Confere só os campos pedidos. RN-09: hora sem dia não existe. */
export function conferirFicha<C extends CampoDaFicha>(campos: readonly C[], valores: Record<string, string>): { dados: Pick<FichaDigitada, C>; erro?: undefined } | { dados?: undefined; erro: string; campo?: string } {
  const lido = esquemaFicha.pick(Object.fromEntries(campos.map((c) => [c, true])) as Record<CampoDaFicha, true>).safeParse(valores);
  if (!lido.success) return primeiroErro(lido.error);
  const dados = lido.data as FichaDigitada;
  if (dados.proximo_contato_hora && !dados.proximo_contato_em) return { erro: "Escolha o dia desse horário.", campo: "proximo_contato_em" };
  return { dados };
}

/** O que faz falta para atender bem, na ordem em que se costuma perguntar. */
const ESSENCIAIS = ["telefone", "veiculo_modelo", "veiculo_ano", "cidade", "veiculo_placa", "email", "origem", "proximo_contato_em"] as const satisfies readonly CampoDaFicha[];
export type CampoEssencial = (typeof ESSENCIAIS)[number];

/** RN-41: quanto da ficha está preenchido. Cliente decidido não precisa de próximo contato (RN-09). */
export function preenchimento(ficha: Partial<Record<CampoEssencial, unknown>>, ativo: boolean): { feitos: number; total: number; faltam: CampoEssencial[] } {
  const contam = ESSENCIAIS.filter((c) => ativo || c !== "proximo_contato_em");
  const faltam = contam.filter((c) => ficha[c] === null || ficha[c] === undefined || ficha[c] === "");
  return { feitos: contam.length - faltam.length, total: contam.length, faltam };
}

/** O cadastro em passos: o que se preenche em cada um. O último passo, a revisão, não tem campo. */
export const PASSOS_DO_CADASTRO = [
  { id: "dados", campos: ["nome", "telefone", "email", "cidade", "uf", "origem"] },
  { id: "veiculo", campos: ["veiculo_marca", "veiculo_modelo", "veiculo_ano", "veiculo_placa", "veiculo_cor", "veiculo_uso"] },
  { id: "relacionamento", campos: ["temperatura", "proximo_passo", "proximo_contato_em", "proximo_contato_hora", "objecoes", "interesses", "observacoes"] },
  { id: "revisao", campos: [] },
] as const satisfies readonly { id: string; campos: readonly CampoDaFicha[] }[];

/** O passo onde o campo está. Campo que não é da ficha cai no primeiro. */
export const passoDoCampo = (campo: string) => Math.max(0, PASSOS_DO_CADASTRO.findIndex((p) => (p.campos as readonly string[]).includes(campo)));

/** O primeiro erro nos passos antes de `ate`, com o campo. Null quando está tudo certo. */
export function erroAntesDoPasso(valores: Record<string, string>, ate: number) {
  const campos = PASSOS_DO_CADASTRO.slice(0, ate).flatMap((p) => p.campos as readonly CampoDaFicha[]);
  const lido = conferirFicha(campos, valores);
  return lido.dados ? null : { erro: lido.erro, campo: lido.campo ?? "" };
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
