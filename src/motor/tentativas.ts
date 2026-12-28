/**
 * Segurança: quantas senhas erradas cabem antes de esperar. Por e-mail no mesmo IP, segura
 * quem tenta adivinhar a senha de uma pessoa sem trancar os outros; por IP, quem tenta muitos e-mails.
 */
export const JANELA_DE_TENTATIVAS_MIN = 15;
export const ERROS_POR_EMAIL = 5;
export const ERROS_POR_IP = 20;

export function entradaBloqueada(errosDoEmail: number, errosDoIp: number): boolean {
  return errosDoEmail >= ERROS_POR_EMAIL || errosDoIp >= ERROS_POR_IP;
}

/** O IP de quem pede, do primeiro valor do x-forwarded-for (a Vercel põe o do visitante primeiro). */
export function ipDoPedido(encaminhado: string | null, real: string | null): string {
  return (encaminhado?.split(",")[0] ?? real ?? "").trim().slice(0, 64) || "desconhecido";
}
