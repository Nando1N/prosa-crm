"use client";

import { Search, X } from "lucide-react";
import { type ComponentProps, useRef } from "react";
import { Pontos } from "./marca";

/** O campo de busca de todas as telas: lupa, X para limpar e os três pontos no lugar da lupa enquanto procura. */
export function CampoDeBusca({
  rotulo,
  value,
  aoMudar,
  buscando = false,
  ...resto
}: { rotulo: string; value: string; aoMudar: (texto: string) => void; buscando?: boolean } & Omit<ComponentProps<"input">, "type" | "value" | "onChange">) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <span className="busca">
      <span className="busca-icone">{buscando ? <Pontos /> : <Search className="icone" aria-hidden />}</span>
      <input ref={campo} type="search" aria-label={rotulo} maxLength={60} autoComplete="off" spellCheck={false} enterKeyHint="search" value={value} onChange={(e) => aoMudar(e.target.value)} {...resto} />
      {value && (
        <button
          type="button"
          className="busca-limpar"
          aria-label="Limpar a busca"
          onClick={() => {
            aoMudar("");
            campo.current?.focus();
          }}
        >
          <X className="icone" aria-hidden />
        </button>
      )}
    </span>
  );
}
