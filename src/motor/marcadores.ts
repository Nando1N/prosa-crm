import { z } from "zod";

/** RN-41: marcadores que o time dá aos clientes. A lista é do gestor. */
export const CORES_DO_MARCADOR = ["cinza", "verde", "azul", "amarelo", "vermelho", "roxo"] as const;
export type CorDoMarcador = (typeof CORES_DO_MARCADOR)[number];
export const ROTULO_COR: Record<CorDoMarcador, string> = { cinza: "Cinza", verde: "Verde", azul: "Azul", amarelo: "Amarelo", vermelho: "Vermelho", roxo: "Roxo" };
export type Marcador = { id: string; nome: string; cor: CorDoMarcador };

export const MAXIMO_DE_MARCADORES = 20;

export const esquemaMarcador = z.object({
  nome: z.string().trim().min(1, "Escreva o nome do marcador.").max(30, "Use no máximo 30 caracteres."),
  cor: z.enum(CORES_DO_MARCADOR, { message: "Escolha uma cor." }),
});
