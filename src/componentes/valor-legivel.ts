import type { Json } from "@/banco/tipos";
import { type Etapa, type MotivoPerda, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, ROTULO_TEMPERATURA, type Temperatura } from "@/motor/funil";
import { formatarTelefone } from "@/motor/telefone";

/** Um valor da ficha do jeito que quem vende lê. */
export function valorLegivel(campo: string, valor: Json | undefined): string {
  if (valor === null || valor === undefined || valor === "") return "vazio";
  if (Array.isArray(valor)) return valor.length ? valor.join(", ") : "vazio";
  if (campo === "etapa") return ROTULO_ETAPA[valor as Etapa] ?? String(valor);
  if (campo === "temperatura") return ROTULO_TEMPERATURA[valor as Temperatura] ?? String(valor);
  if (campo === "motivo_perda") return ROTULO_MOTIVO_PERDA[valor as MotivoPerda] ?? String(valor);
  if (campo === "telefone" && typeof valor === "string") return formatarTelefone(valor);
  if (campo === "proximo_contato_em" && typeof valor === "string") return valor.split("-").reverse().join("/");
  return String(valor);
}
