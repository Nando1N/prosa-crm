"use client";

import { type ReactNode, useId, useState } from "react";

export type Jeito = { id: string; nome: string; apoio: string; icone: ReactNode; conteudo: ReactNode };

/** Os jeitos de atualizar a ficha, um por vez. Os outros continuam montados: nada escrito se perde na troca. */
export function TrazerNovidade({ jeitos }: { jeitos: Jeito[] }) {
  const base = useId();
  const [atual, setAtual] = useState(jeitos[0]!.id);
  return (
    <section className="cartao novidade" aria-labelledby={`${base}-titulo`}>
      <h2 id={`${base}-titulo`}>O que aconteceu?</h2>
      <div className="novidade-jeitos" role="radiogroup" aria-label="Como contar">
        {jeitos.map((j) => (
          <label key={j.id}>
            <input type="radio" name={base} checked={atual === j.id} onChange={() => setAtual(j.id)} />
            {j.icone}
            <span>
              {j.nome}
              <small>{j.apoio}</small>
            </span>
          </label>
        ))}
      </div>
      {jeitos.map((j) => (
        <div key={j.id} hidden={j.id !== atual} className="novidade-corpo">
          {j.conteudo}
        </div>
      ))}
    </section>
  );
}
