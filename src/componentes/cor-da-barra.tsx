"use client";

import { useSyncExternalStore } from "react";
import { lerTema, observarTema } from "./tema";

/** Iguais à --moldura de variaveis.css: a barra do navegador emenda no topo do app. */
const CLARO = "#fcf8f0";
const ESCURO = "#141417";

/** A cor da barra do navegador no celular, que acompanha o tema escolhido no Perfil. */
export function CorDaBarra() {
  const tema = useSyncExternalStore(observarTema, lerTema, () => "auto");
  if (tema !== "auto") return <meta name="theme-color" content={tema === "claro" ? CLARO : ESCURO} />;
  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={CLARO} />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={ESCURO} />
    </>
  );
}
