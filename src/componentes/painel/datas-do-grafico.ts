import type { Periodo } from "@/motor/periodos";

const DIA_E_MES = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });

export const diaCurto = (dia: string) => DIA_E_MES.format(new Date(`${dia}T12:00:00Z`));

/** "14/12" para um dia só; "14/12 a 20/12" para mais. */
export const rotuloDaFatia = (p: Periodo) => (p.inicio === p.fim ? diaCurto(p.inicio) : `${diaCurto(p.inicio)} a ${diaCurto(p.fim)}`);
