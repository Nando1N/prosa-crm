"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type KeyboardEvent, type ReactNode, useRef, useState } from "react";

export type Acao = { nome: string; icone: ReactNode } & ({ href: string } | { aoTocar: () => void });
const FOLGA = 6;

/** O botão ⋯ com as ações de uma linha; `gatilho` e `classe` trocam a cara do botão. Fica na camada de cima do navegador, então a tabela não o corta. */
export function MenuDeAcoes({
  rotulo,
  acoes,
  classe = "botao-de-linha",
  gatilho = <MoreHorizontal className="icone" aria-hidden />,
}: {
  rotulo: string;
  acoes: Acao[];
  classe?: string;
  gatilho?: ReactNode;
}) {
  const botao = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [lugar, setLugar] = useState<CSSProperties>({});

  const abrir = () => {
    const b = botao.current!.getBoundingClientRect();
    const paraCima = innerHeight - b.bottom < 48 * acoes.length + 40;
    setLugar({ right: Math.max(FOLGA, innerWidth - b.right), ...(paraCima ? { bottom: innerHeight - b.top + FOLGA } : { top: b.bottom + FOLGA }) });
    caixa.current?.showPopover();
    caixa.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  };
  const fechar = () => caixa.current?.hidePopover();
  const aoTeclar = (e: KeyboardEvent) => {
    const itens = [...caixa.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
    const i = itens.indexOf(document.activeElement as HTMLElement);
    const para = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 }[e.key];
    if (para !== undefined) {
      e.preventDefault();
      itens.at(para % itens.length)?.focus();
    }
    if (e.key === "Tab") fechar();
  };

  return (
    <>
      <button ref={botao} type="button" className={classe} aria-label={rotulo} aria-haspopup="menu" aria-expanded={aberto} onClick={abrir}>
        {gatilho}
      </button>
      <div
        ref={caixa}
        popover="auto"
        role="menu"
        aria-label={rotulo}
        className="menu-de-acoes"
        style={lugar}
        onKeyDown={aoTeclar}
        onToggle={(e) => {
          setAberto(e.newState === "open");
          if (e.newState === "closed" && caixa.current?.contains(document.activeElement)) botao.current?.focus();
        }}
      >
        {acoes.map((a) =>
          "href" in a ? (
            <Link key={a.nome} role="menuitem" tabIndex={-1} href={a.href} onClick={fechar}>
              {a.icone}
              {a.nome}
            </Link>
          ) : (
            <button
              key={a.nome}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                fechar();
                a.aoTocar();
              }}
            >
              {a.icone}
              {a.nome}
            </button>
          ),
        )}
      </div>
    </>
  );
}
