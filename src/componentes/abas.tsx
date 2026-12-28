"use client";

import { type ReactNode, useId, useRef, useState, useSyncExternalStore } from "react";
import { grupoDoCampo, useAoEditar } from "./editar-ficha";

function assinarEndereco(avisar: () => void) {
  window.addEventListener("hashchange", avisar);
  return () => window.removeEventListener("hashchange", avisar);
}

export type Aba = { id: string; rotulo: string; contador?: number; conteudo: ReactNode };

/**
 * Abas acessíveis: setas, Home e End trocam de aba; o endereço guarda a aba
 * (#conversa) para voltar nela. As abas escondidas continuam montadas, então
 * um formulário pela metade não se perde ao trocar.
 */
export function Abas({ abas, inicial, abaDaEdicao }: { abas: Aba[]; inicial?: string; /** A aba que se abre quando alguém pede para editar um campo. */ abaDaEdicao?: string }) {
  const base = useId();
  const doEndereco = useSyncExternalStore(assinarEndereco, () => window.location.hash.slice(1), () => "");
  const [escolhida, setAtiva] = useState<string | null>(null);
  const ativa = escolhida ?? (abas.some((a) => a.id === doEndereco) ? doEndereco : (inicial ?? abas[0]?.id));
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);

  useAoEditar((campo) => abaDaEdicao && grupoDoCampo(campo) !== "retorno" && setAtiva(abaDaEdicao));

  function escolher(id: string, focar = false) {
    setAtiva(id);
    history.replaceState(null, "", `#${id}`);
    if (focar) botoes.current[abas.findIndex((a) => a.id === id)]?.focus();
  }

  function teclado(e: React.KeyboardEvent, i: number) {
    const ultimo = abas.length - 1;
    const proximo = e.key === "ArrowRight" ? (i === ultimo ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? ultimo : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? ultimo : null;
    if (proximo === null) return;
    e.preventDefault();
    escolher(abas[proximo]!.id, true);
  }

  return (
    <div className="abas">
      <div role="tablist" aria-label="Partes da ficha" className="abas-lista">
        {abas.map((aba, i) => (
          <button
            key={aba.id}
            ref={(el) => {
              botoes.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-aba-${aba.id}`}
            aria-controls={`${base}-painel-${aba.id}`}
            aria-selected={ativa === aba.id}
            tabIndex={ativa === aba.id ? 0 : -1}
            className="aba"
            onClick={() => escolher(aba.id)}
            onKeyDown={(e) => teclado(e, i)}
          >
            {aba.rotulo}
            {aba.contador ? <span className="contador">{aba.contador}</span> : null}
          </button>
        ))}
      </div>
      {abas.map((aba) => (
        <div key={aba.id} role="tabpanel" id={`${base}-painel-${aba.id}`} aria-labelledby={`${base}-aba-${aba.id}`} hidden={ativa !== aba.id} className="abas-painel">
          {aba.conteudo}
        </div>
      ))}
    </div>
  );
}
