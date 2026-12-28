"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const TEMAS = [
  { valor: "auto", rotulo: "Do aparelho", icone: Monitor },
  { valor: "claro", rotulo: "Claro", icone: Sun },
  { valor: "escuro", rotulo: "Escuro", icone: Moon },
] as const;
type Tema = (typeof TEMAS)[number]["valor"];

/** O tema aplicado mora no <html>; o script do layout o põe lá antes de pintar. */
const lerTema = (): Tema => (document.documentElement.dataset.tema as Tema | undefined) ?? "auto";
const observar = (avisar: () => void) => {
  const olheiro = new MutationObserver(avisar);
  olheiro.observe(document.documentElement, { attributeFilter: ["data-tema"] });
  return () => olheiro.disconnect();
};

function aplicar(tema: Tema) {
  if (tema === "auto") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  try {
    if (tema === "auto") localStorage.removeItem("tema");
    else localStorage.setItem("tema", tema);
  } catch {
    // Navegador sem armazenamento: vale até fechar a página.
  }
}

export function EscolherTema() {
  const atual = useSyncExternalStore(observar, lerTema, () => null);
  return (
    <fieldset className="temas">
      <legend className="suave">Vale só neste aparelho.</legend>
      {TEMAS.map(({ valor, rotulo, icone: Icone }) => (
        <label key={valor}>
          <input type="radio" name="tema" value={valor} checked={atual === valor} onChange={() => aplicar(valor)} />
          <Icone className="icone" aria-hidden />
          {rotulo}
        </label>
      ))}
    </fieldset>
  );
}
