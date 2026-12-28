"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { lerTema, mudarTema, observarTema } from "./tema";

const TEMAS = [
  { valor: "auto", rotulo: "Do aparelho", icone: Monitor },
  { valor: "claro", rotulo: "Claro", icone: Sun },
  { valor: "escuro", rotulo: "Escuro", icone: Moon },
] as const;

export function EscolherTema() {
  const atual = useSyncExternalStore(observarTema, lerTema, () => null);
  return (
    <fieldset className="temas">
      <legend className="suave">Vale só neste aparelho.</legend>
      {TEMAS.map(({ valor, rotulo, icone: Icone }) => (
        <label key={valor}>
          <input type="radio" name="tema" value={valor} checked={atual === valor} onChange={() => mudarTema(valor)} />
          <Icone className="icone" aria-hidden />
          {rotulo}
        </label>
      ))}
    </fieldset>
  );
}
