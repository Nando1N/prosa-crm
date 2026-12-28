import { enderecoDaLista, type Situacao } from "./lista-de-clientes";

/**
 * RN-38: o que espera pela pessoa, visto do menu. As contas são as mesmas dos filtros da
 * lista (RN-34): o número do aviso é o tanto de clientes que a lista mostra ao tocar nele.
 */
type ComAviso = Exclude<Situacao, "ativos">;
export type ContagemDosAvisos = Record<ComAviso, number>;
export type Aviso = { situacao: ComAviso; total: number; titulo: string; apoio: string; href: string };

const FRASES: Record<ComAviso, { um: string; varios: string; apoio: string }> = {
  atrasados: { um: "retorno atrasado", varios: "retornos atrasados", apoio: "A data combinada já passou." },
  hoje: { um: "retorno para hoje", varios: "retornos para hoje", apoio: "O contato foi combinado para hoje." },
  esfriando: { um: "cliente esfriando", varios: "clientes esfriando", apoio: "Tempo demais sem conversa." },
  sem_data: { um: "cliente sem próximo contato", varios: "clientes sem próximo contato", apoio: "Nenhuma data marcada." },
};
const ORDEM: ComAviso[] = ["atrasados", "hoje", "esfriando", "sem_data"];

/** Os avisos com alguém dentro, do mais urgente para o menos. */
export function montarAvisos(contagem: ContagemDosAvisos): Aviso[] {
  return ORDEM.flatMap((situacao) => {
    const total = contagem[situacao];
    const { um, varios, apoio } = FRASES[situacao];
    return total ? [{ situacao, total, titulo: `${total} ${total === 1 ? um : varios}`, apoio, href: enderecoDaLista({ situacao }) }] : [];
  });
}

/** O número do sino: quem tem contato combinado para hoje ou para antes. */
export const paraFalarHoje = (c: ContagemDosAvisos) => c.atrasados + c.hoje;

/** O número ao lado de Hoje, igual ao "para cuidar hoje" da tela: atrasados, de hoje e sem data (RN-10). */
export const paraCuidarHoje = (c: ContagemDosAvisos) => c.atrasados + c.hoje + c.sem_data;

/** Cabe no selo: "7", "99+". */
export const noSelo = (n: number) => (n > 99 ? "99+" : String(n));
