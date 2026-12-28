import type { ReactNode } from "react";
import { Simbolo } from "./marca";

/** Erro e não encontrado: o que houve e o que fazer, com a cara da marca. */
export function TelaDeAviso({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="tela-de-aviso">
      <Simbolo altura={64} />
      <h1>{titulo}</h1>
      <p className="suave">{texto}</p>
      <div className="acoes">{children}</div>
    </div>
  );
}
