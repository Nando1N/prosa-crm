"use client";

import { startTransition, useActionState } from "react";
import type { Retorno } from "./formulario";

/** Um botão que chama uma ação do servidor e diz o resultado ao lado. */
export function BotaoDeAcao({
  acao,
  rotulo,
  classe = "claro",
  confirmar,
}: {
  acao: (anterior: Retorno) => Promise<Retorno>;
  rotulo: string;
  classe?: string;
  /** Pergunta antes de agir. */
  confirmar?: string;
}) {
  const [retorno, agir, agindo] = useActionState(acao, null);
  return (
    <span className="botao-com-motivo">
      <button
        type="button"
        className={`botao pequeno ${classe}`}
        disabled={agindo}
        aria-busy={agindo || undefined}
        onClick={() => {
          if (confirmar && !window.confirm(confirmar)) return;
          startTransition(() => agir());
        }}
      >
        {agindo ? "Um instante…" : rotulo}
      </button>
      {retorno?.erro && (
        <small className="recado-curto erro" role="alert">
          {retorno.erro}
        </small>
      )}
      {retorno?.ok && (
        <small className="recado-curto ok" role="status">
          {retorno.ok}
        </small>
      )}
    </span>
  );
}
