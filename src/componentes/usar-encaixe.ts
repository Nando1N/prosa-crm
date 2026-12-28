import { type RefObject, useLayoutEffect, useRef } from "react";

export const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Quando a lista muda, cada item desliza do lugar antigo para o novo, até de uma coluna
 * para outra. Os itens levam `data-item`; a caixa precisa ser o pai posicionado deles.
 */
export function useEncaixe(caixa: RefObject<HTMLElement | null>) {
  const lugares = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const antes = lugares.current;
    const agora = new Map<string, { x: number; y: number }>();
    const parado = semMovimento();
    for (const item of caixa.current?.querySelectorAll<HTMLElement>("[data-item]") ?? []) {
      if (!item.offsetParent) continue;
      const lugar = { x: item.offsetLeft, y: item.offsetTop };
      agora.set(item.dataset.item!, lugar);
      const de = antes.get(item.dataset.item!);
      if (!de || parado || (de.x === lugar.x && de.y === lugar.y)) continue;
      // Soma com o movimento que ainda estiver acontecendo, para não dar tranco.
      item.animate([{ transform: `translate(${de.x - lugar.x}px, ${de.y - lugar.y}px)` }, { transform: "translate(0, 0)" }], {
        duration: 260,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
        composite: "add",
      });
    }
    lugares.current = agora;
  });
}
