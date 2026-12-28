/**
 * RN-31: aviso de cota da IA. Quando a IA gratuita acaba, toda tela diz isso com
 * clareza, para ninguém achar que o Prosa quebrou. Há duas cotas:
 * - a de cada pessoa, `IA_LIMITE_DIARIO` leituras por dia (RN-18), que volta à meia-noite;
 * - a do Google, no nível gratuito, que responde 429 quando acaba.
 */

/** O texto que a leitura grava quando o Google responde 429. A função do banco procura por ele. */
export const ERRO_DE_COTA_DO_GOOGLE = "A cota gratuita da IA acabou por agora.";

/** Por quanto tempo um 429 sem leitura boa depois dele ainda vale como "cota do Google acabou". */
export const JANELA_DA_COTA_DO_GOOGLE_MIN = 60;

export type SituacaoDaIa = {
  usadas: number;
  limite: number;
  ultimaFalhaDeCota: Date | null;
  ultimoSucesso: Date | null;
};

export type AvisoDaCota = { tipo: "pessoal" | "google"; titulo: string; texto: string };

export function avisoDaCota(s: SituacaoDaIa, agora: Date): AvisoDaCota | null {
  if (s.limite > 0 && s.usadas >= s.limite) {
    return {
      tipo: "pessoal",
      titulo: "A cota de IA de hoje acabou. Não é falha do Prosa.",
      texto:
        `Cada pessoa tem ${s.limite} leituras por dia na versão gratuita, e volta à meia-noite. ` +
        "O resto funciona: as conversas ficam salvas para ler depois, o assistente do WhatsApp segue respondendo e a ficha pode ser editada à mão.",
    };
  }
  const falha = s.ultimaFalhaDeCota;
  if (falha && (!s.ultimoSucesso || s.ultimoSucesso < falha)) {
    const minutos = (agora.getTime() - falha.getTime()) / 60000;
    if (minutos >= 0 && minutos <= JANELA_DA_COTA_DO_GOOGLE_MIN) {
      return {
        tipo: "google",
        titulo: "A cota gratuita da IA do Google acabou por agora. Não é falha do Prosa.",
        texto:
          "O Prosa usa o nível gratuito do Gemini, que tem limite por minuto e por dia; costuma voltar em minutos. " +
          "As conversas ficam salvas (use Ler de novo depois) e o resto do Prosa funciona normalmente.",
      };
    }
  }
  return null;
}
