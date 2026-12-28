"use client";

import { startTransition, useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import { BotaoEnviar } from "./base";

/** O que a ação do servidor responde. `campo` é o name do campo errado: a tela marca e leva o cursor até ele. */
export type Retorno = { erro?: string; ok?: string; aviso?: string; campo?: string } | null;
export type Acao = (anterior: Retorno, dados: FormData) => Promise<Retorno>;

/** Marca o campo errado, liga ao recado e leva o cursor até ele. */
export function apontarCampo(form: HTMLFormElement | null, campo: string, idDoRecado: string) {
  const el = form?.elements.namedItem(campo);
  if (!(el instanceof HTMLElement)) return;
  el.setAttribute("aria-invalid", "true");
  el.setAttribute("aria-describedby", idDoRecado);
  el.focus();
}

/** Formulário ligado a uma ação do servidor, com o resultado dito na tela. */
export function Formulario({
  acao,
  children,
  botao = "Salvar",
  classe = "",
  aoConcluir,
  avisarAoSair = false,
  limparAoConcluir = false,
  rodape,
  aoErrarCampo,
}: {
  acao: Acao;
  children?: ReactNode;
  botao?: ReactNode;
  classe?: string;
  /** Recebe o recado do servidor, para quem o mostra em outro lugar. */
  aoConcluir?: (recado: string) => void;
  /** Pergunta antes de fechar a página com campos mudados e não salvos. */
  avisarAoSair?: boolean;
  /** Esvazia os campos depois de dar certo (anotação, conversa colada). */
  limparAoConcluir?: boolean;
  /** Troca o botão de enviar por outros. Quem o usa confere os campos: a checagem do navegador é desligada. */
  rodape?: (enviando: boolean) => ReactNode;
  /** O servidor recusou um campo. Serve para mostrá-lo antes de o cursor ir até ele. */
  aoErrarCampo?: (campo: string) => void;
}) {
  const [retorno, enviar, enviando] = useActionState(acao, null);
  const form = useRef<HTMLFormElement>(null);
  const idDoRecado = useId();
  const sujo = useRef(false);
  const errou = useRef(aoErrarCampo);
  useEffect(() => {
    errou.current = aoErrarCampo;
  });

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
    const { campo } = retorno;
    errou.current?.(campo);
    // Um quadro depois: se o campo estava escondido, a tela já o mostrou.
    const quadro = requestAnimationFrame(() => apontarCampo(form.current, campo, idDoRecado));
    return () => cancelAnimationFrame(quadro);
  }, [retorno, idDoRecado]);

  const concluir = useRef(aoConcluir);
  useEffect(() => {
    concluir.current = aoConcluir;
  });
  useEffect(() => {
    if (retorno?.ok || retorno?.aviso) {
      concluir.current?.(retorno.ok ?? retorno.aviso ?? "");
      if (limparAoConcluir) form.current?.reset();
    }
    if (retorno?.erro) sujo.current = true;
  }, [retorno, limparAoConcluir]);

  return (
    <form
      ref={form}
      className={`formulario ${classe}`}
      noValidate={rodape !== undefined}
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
      {rodape?.(enviando) ?? (
        <div className="acoes">
          <BotaoEnviar enviando={enviando}>{botao}</BotaoEnviar>
        </div>
      )}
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
