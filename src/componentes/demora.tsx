"use client";

import { useEffect, useState } from "react";

const PACIENCIA = 6000;

/** Quando o carregamento passa do normal, diz o porquê provável e dá uma saída. */
export function Demora() {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const relogio = setTimeout(() => setDemorou(true), PACIENCIA);
    return () => clearTimeout(relogio);
  }, []);
  if (!demorou) return null;
  return (
    <p className="demora">
      Está demorando mais que o normal. Pode ser a conexão.
      <button type="button" className="botao claro pequeno" onClick={() => location.reload()}>
        Tentar de novo
      </button>
    </p>
  );
}
