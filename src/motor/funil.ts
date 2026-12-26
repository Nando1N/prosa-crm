/** O funil de venda de proteção veicular (RN-05) e a temperatura do cliente (RN-11). */

export const ETAPAS = ["novo", "conversando", "cotacao_enviada", "negociando", "fechado", "perdido"] as const;
export type Etapa = (typeof ETAPAS)[number];

export const ETAPAS_ATIVAS = ["novo", "conversando", "cotacao_enviada", "negociando"] as const;
export type EtapaAtiva = (typeof ETAPAS_ATIVAS)[number];

export const ROTULO_ETAPA: Record<Etapa, string> = {
  novo: "Novo",
  conversando: "Conversando",
  cotacao_enviada: "Cotação enviada",
  negociando: "Negociando",
  fechado: "Fechado",
  perdido: "Perdido",
};

export function estaAtiva(etapa: Etapa): etapa is EtapaAtiva {
  return (ETAPAS_ATIVAS as readonly string[]).includes(etapa);
}

export const MOTIVOS_PERDA = ["preco", "ja_tem_protecao", "sem_resposta", "desistiu", "fora_do_perfil", "outro"] as const;
export type MotivoPerda = (typeof MOTIVOS_PERDA)[number];

export const ROTULO_MOTIVO_PERDA: Record<MotivoPerda, string> = {
  preco: "Preço",
  ja_tem_protecao: "Já tem proteção",
  sem_resposta: "Parou de responder",
  desistiu: "Desistiu",
  fora_do_perfil: "Fora do perfil",
  outro: "Outro",
};

export const TEMPERATURAS = ["quente", "morno", "frio"] as const;
export type Temperatura = (typeof TEMPERATURAS)[number];

export const ROTULO_TEMPERATURA: Record<Temperatura, string> = {
  quente: "Quente",
  morno: "Morno",
  frio: "Frio",
};
