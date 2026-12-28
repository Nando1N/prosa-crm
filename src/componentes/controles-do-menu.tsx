"use client";

import { PanelLeftClose, PanelLeftOpen, Pin, PinOff } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useSyncExternalStore } from "react";
import { LARGURA, lerLargura, lerMenu, type Menu, mudarLargura, mudarMenu, observarMenu } from "./menu-lateral";

const useMenu = () => useSyncExternalStore<Menu>(observarMenu, lerMenu, () => "fixo");
const recolherOuAbrir = () => mudarMenu(lerMenu() === "fixo" ? "recolhido" : "fixo");

/** Recolher ou abrir, e fixar ou soltar. Solto, o menu abre com o mouse em cima e fecha quando ele sai. */
export function BotoesDoMenu() {
  const menu = useMenu();
  const solto = menu === "solto";

  useEffect(() => {
    const aoTeclar = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "b" || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      recolherOuAbrir();
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, []);

  const recolher = menu === "recolhido" ? "Abrir o menu" : "Recolher o menu";
  const fixar = solto ? "Fixar o menu aberto" : "Soltar o menu: abre com o mouse em cima";
  return (
    <div className="botoes-do-menu">
      <button type="button" className="botao-do-menu fixar" aria-pressed={!solto} aria-label={fixar} title={fixar} onClick={() => mudarMenu(solto ? "fixo" : "solto")}>
        {solto ? <Pin className="icone" aria-hidden /> : <PinOff className="icone" aria-hidden />}
      </button>
      <button type="button" className="botao-do-menu recolher" aria-label={recolher} title={`${recolher} (Ctrl B)`} onClick={() => mudarMenu(menu === "recolhido" ? "fixo" : "recolhido")}>
        {menu === "recolhido" ? <PanelLeftOpen className="icone" aria-hidden /> : <PanelLeftClose className="icone" aria-hidden />}
      </button>
    </div>
  );
}

/** A borda do menu: arrastar muda a largura, as setas também, e dois toques voltam ao padrão. */
export function BordaDoMenu() {
  const largura = useSyncExternalStore(observarMenu, lerLargura, () => LARGURA.padrao);

  const arrastar = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const borda = e.currentTarget;
    const inicio = { x: e.clientX, largura: lerLargura() };
    borda.setPointerCapture(e.pointerId);
    document.documentElement.dataset.ajustando = "";
    const mover = (m: globalThis.PointerEvent) => mudarLargura(inicio.largura + m.clientX - inicio.x, false);
    const soltar = () => {
      borda.removeEventListener("pointermove", mover);
      delete document.documentElement.dataset.ajustando;
      mudarLargura(lerLargura());
    };
    borda.addEventListener("pointermove", mover);
    borda.addEventListener("lostpointercapture", soltar, { once: true });
  };
  const teclar = (e: KeyboardEvent) => {
    const para = { ArrowLeft: largura - 16, ArrowRight: largura + 16, Home: LARGURA.minima, End: LARGURA.maxima, Enter: LARGURA.padrao }[e.key];
    if (para === undefined) return;
    e.preventDefault();
    mudarLargura(para);
  };

  return (
    <div
      className="borda-do-menu"
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura do menu"
      aria-valuemin={LARGURA.minima}
      aria-valuemax={LARGURA.maxima}
      aria-valuenow={largura}
      tabIndex={0}
      title="Arraste para mudar a largura. Dois toques voltam ao padrão."
      onPointerDown={arrastar}
      onDoubleClick={() => mudarLargura(LARGURA.padrao)}
      onKeyDown={teclar}
    />
  );
}
