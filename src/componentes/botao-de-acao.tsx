"use client";

import { startTransition, type ReactNode, useActionState, useState } from "react";
import type { Retorno } from "./formulario";
import { Pontos } from "./marca";

/**
 * Um botão que chama uma ação do servidor e diz o resultado ao lado.
 * Com `confirmar`, pede um segundo toque na própria tela, sem janela do navegador.
 */
export function BotaoDeAcao<R extends NonNullable<Retorno>>({
  acao,
  rotulo,
  classe = "claro",
  confirmar,
  mostrar,
}: {
  acao: (anterior: R | null) => Promise<R | null>;
  rotulo: string;
  classe?: string;
  /** Texto da pergunta antes de agir. */
  confirmar?: string;
  /** Um resultado que precisa de mais que uma frase. Quando devolve algo, toma o lugar do recado. */
  mostrar?: (retorno: R) => ReactNode;
}) {
  const [retorno, agir, agindo] = useActionState<R | null>(acao as (anterior: Awaited<R> | null) => Promise<R | null>, null);
  const detalhe = retorno && mostrar?.(retorno);
  const [perguntando, setPerguntando] = useState(false);
  const executar = () => {
    setPerguntando(false);
    startTransition(() => agir());
  };

  return (
    <span className="botao-com-motivo">
      {perguntando ? (
        <span className="confirmacao" role="group" aria-label={rotulo}>
          <small>{confirmar}</small>
          <span className="linha-de-botoes">
            <button type="button" className={`botao pequeno ${classe}`} onClick={executar} autoFocus>
              Sim, {rotulo.toLowerCase()}
            </button>
            <button type="button" className="botao pequeno claro" onClick={() => setPerguntando(false)}>
              Cancelar
            </button>
          </span>
        </span>
      ) : (
        <button
          type="button"
          className={`botao pequeno ${classe}`}
          disabled={agindo}
          aria-busy={agindo || undefined}
          onClick={() => (confirmar ? setPerguntando(true) : executar())}
        >
          {agindo ? <>Um instante<Pontos /></> : rotulo}
        </button>
      )}
      {retorno?.erro && (
        <small className="recado-curto erro" role="alert">
          {retorno.erro}
        </small>
      )}
      {detalhe}
      {retorno?.ok && !detalhe && (
        <small className="recado-curto ok" role="status">
          {retorno.ok}
        </small>
      )}
    </span>
  );
}
