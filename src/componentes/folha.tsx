"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

export function abrirFolha(id: string) {
  const folha = document.getElementById(id) as HTMLDialogElement | null;
  if (folha && !folha.open) folha.showModal();
}

/** A janela que sobe de baixo no celular. Fecha no X, no Esc, no toque fora e ao seguir um link de dentro. */
export function Folha({ id, titulo, lateral = false, children }: { id: string; titulo: string; lateral?: boolean; children: ReactNode }) {
  return (
    <dialog
      id={id}
      className={lateral ? "folha gaveta" : "folha"}
      aria-labelledby={`${id}-titulo`}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as Element).closest("a")) e.currentTarget.close();
      }}
    >
      <div className="folha-conteudo">
        <div className="folha-topo">
          <h2 id={`${id}-titulo`}>{titulo}</h2>
          <button type="button" className="botao-fechar" onClick={(e) => e.currentTarget.closest("dialog")?.close()} aria-label="Fechar">
            <X className="icone" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
