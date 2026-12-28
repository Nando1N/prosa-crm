"use client";

import { startTransition, useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import { Pontos } from "./marca";

/** O que a ação do servidor responde. `campo` é o name do campo errado: a tela marca e leva o cursor até ele. */
export type Retorno = { erro?: string; ok?: string; aviso?: string; campo?: string } | null;
export type Acao = (anterior: Retorno, dados: FormData) => Promise<Retorno>;

/** Formulário ligado a uma ação do servidor, com o resultado dito na tela. */
export function Formulario({
  acao,
  children,
  botao = "Salvar",
  classe = "",
  aoConcluir,
  avisarAoSair = false,
  limparAoConcluir = false,
}: {
  acao: Acao;
  children?: ReactNode;
  botao?: ReactNode;
  classe?: string;
  aoConcluir?: () => void;
  /** Pergunta antes de fechar a página com campos mudados e não salvos. */
  avisarAoSair?: boolean;
  /** Esvazia os campos depois de dar certo (anotação, conversa colada). */
  limparAoConcluir?: boolean;
}) {
  const [retorno, enviar, enviando] = useActionState(acao, null);
  const form = useRef<HTMLFormElement>(null);
  const idDoRecado = useId();
  const sujo = useRef(false);

  useEffect(() => {
    if (!avisarAoSair) return;
    const aoFechar = (e: BeforeUnloadEvent) => {
      if (!sujo.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aoFechar);
    return () => window.removeEventListener("beforeunload", aoFechar);
  }, [avisarAoSair]);

  useEffect(() => {
    if (!retorno?.campo || !form.current) return;
    const el = form.current.elements.namedItem(retorno.campo);
    if (el instanceof HTMLElement) {
      el.setAttribute("aria-invalid", "true");
      el.setAttribute("aria-describedby", idDoRecado);
      el.focus();
    }
  }, [retorno, idDoRecado]);

  const concluir = useRef(aoConcluir);
  useEffect(() => {
    concluir.current = aoConcluir;
  });
  useEffect(() => {
    if (retorno?.ok || retorno?.aviso) {
      concluir.current?.();
      if (limparAoConcluir) form.current?.reset();
    }
    if (retorno?.erro) sujo.current = true;
  }, [retorno, limparAoConcluir]);

  return (
    <form
      ref={form}
      className={`formulario ${classe}`}
      onInput={(e) => {
        sujo.current = true;
        (e.target as HTMLElement).removeAttribute("aria-invalid");
      }}
      // onSubmit em vez de action: o React limparia os campos depois de um erro.
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        sujo.current = false;
        startTransition(() => enviar(dados));
      }}
    >
      {children}
      {retorno?.erro && (
        <p className="recado erro" role="alert" id={idDoRecado}>
          {retorno.erro}
        </p>
      )}
      {retorno?.ok && (
        <p className="recado ok" role="status">
          {retorno.ok}
        </p>
      )}
      {retorno?.aviso && (
        <p className="recado aviso" role="status">
          {retorno.aviso}
        </p>
      )}
      <div className="acoes">
        <button className="botao" disabled={enviando} aria-busy={enviando || undefined}>
          {enviando ? <>Um instante<Pontos /></> : botao}
        </button>
      </div>
    </form>
  );
}

export function Campo({ rotulo, dica, children, classe = "" }: { rotulo: string; dica?: ReactNode; children: ReactNode; classe?: string }) {
  return (
    <label className={`campo ${classe}`}>
      <span>{rotulo}</span>
      {children}
      {dica && <small>{dica}</small>}
    </label>
  );
}
