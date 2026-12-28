/** O jeito do menu lateral neste aparelho. Mora no <html>; o script do layout o põe lá antes de pintar. */
export type Menu = "fixo" | "recolhido" | "solto";

/** Em pixels. O mínimo é o que cabe o maior nome de tela com o número ao lado. */
export const LARGURA = { minima: 224, padrao: 248, maxima: 360 } as const;

const raiz = () => document.documentElement;

export const lerMenu = (): Menu => (raiz().dataset.menu as Menu | undefined) ?? "fixo";
export const lerLargura = () => parseInt(raiz().style.getPropertyValue("--menu-largura"), 10) || LARGURA.padrao;

export function observarMenu(avisar: () => void) {
  const olheiro = new MutationObserver(avisar);
  olheiro.observe(raiz(), { attributeFilter: ["data-menu", "style"] });
  return () => olheiro.disconnect();
}

function guardar(chave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    // Navegador sem armazenamento: vale até fechar a página.
  }
}

export function mudarMenu(menu: Menu) {
  if (menu === "fixo") delete raiz().dataset.menu;
  else raiz().dataset.menu = menu;
  guardar("menu", menu === "fixo" ? null : menu);
}

/** Muda a largura dentro dos limites; só guarda quando a pessoa solta. */
export function mudarLargura(pixels: number, guardando = true) {
  const largura = Math.round(Math.min(LARGURA.maxima, Math.max(LARGURA.minima, pixels)));
  raiz().style.setProperty("--menu-largura", `${largura}px`);
  if (guardando) guardar("menu-largura", largura === LARGURA.padrao ? null : String(largura));
}
