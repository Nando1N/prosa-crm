"use client";

import { type KeyboardEvent, useState } from "react";

/** Setas, Home, End e Enter numa lista de opções, para quem escolhe sem tirar a mão do teclado. */
export function useSetas(total: number, escolher: (i: number) => void) {
  const [marcado, setAtivo] = useState(0);
  const ativo = Math.max(0, Math.min(marcado, total - 1));
  const ir = (i: number, lista: Element | null) => {
    setAtivo(i);
    lista?.children[i]?.scrollIntoView({ block: "nearest" });
  };
  const aoTeclar = (e: KeyboardEvent, lista: Element | null) => {
    if (total === 0) return;
    const destino = { ArrowDown: (ativo + 1) % total, ArrowUp: (ativo - 1 + total) % total, Home: 0, End: total - 1 }[e.key];
    if (destino !== undefined) {
      e.preventDefault();
      ir(destino, lista);
    } else if (e.key === "Enter") {
      e.preventDefault();
      escolher(ativo);
    }
  };
  return { ativo, setAtivo, aoTeclar };
}
