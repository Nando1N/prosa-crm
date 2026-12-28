import { CircleCheck, CircleX, FileText, Flame, Handshake, type LucideIcon, MessageCircle, Snowflake, Sparkles, Thermometer } from "lucide-react";
import { ETAPAS, type Etapa, ROTULO_ETAPA, ROTULO_TEMPERATURA, TEMPERATURAS, type Temperatura } from "@/motor/funil";
import type { Opcao } from "./escolha";

const DA_ETAPA: Record<Etapa, LucideIcon> = { novo: Sparkles, conversando: MessageCircle, cotacao_enviada: FileText, negociando: Handshake, fechado: CircleCheck, perdido: CircleX };
const DA_TEMPERATURA: Record<Temperatura, LucideIcon> = { quente: Flame, morno: Thermometer, frio: Snowflake };

/** O mesmo desenho para a mesma etapa em toda tela: filtro, funil, ficha. */
export function IconeDaEtapa({ etapa }: { etapa: Etapa }) {
  const Icone = DA_ETAPA[etapa];
  return <Icone className={`icone cor-${etapa}`} aria-hidden />;
}

export function IconeDaTemperatura({ temperatura }: { temperatura: Temperatura }) {
  const Icone = DA_TEMPERATURA[temperatura];
  return <Icone className={`icone cor-${temperatura}`} aria-hidden />;
}

export const OPCOES_DE_ETAPA: Opcao[] = ETAPAS.map((id) => ({ id, nome: ROTULO_ETAPA[id], marca: <IconeDaEtapa etapa={id} /> }));
export const OPCOES_DE_TEMPERATURA: Opcao[] = TEMPERATURAS.map((id) => ({ id, nome: ROTULO_TEMPERATURA[id], marca: <IconeDaTemperatura temperatura={id} /> }));
