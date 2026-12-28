import { type PointerEvent as ToqueNoCartao, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { semMovimento } from "./usar-encaixe";

/** Onde o cartão cairia: a coluna e a posição nela. */
export type Vaga<C extends string> = { coluna: C; indice: number };
type Pego<T, C extends string> = { item: T; casa: Vaga<C>; vaga: Vaga<C>; largura: number; pousando: boolean };

const FOLGA_DO_CLIQUE = 6;
const TOQUE_LONGO = 260;
const BORDA_QUE_ROLA = 90;
const POUSO = 220;

/**
 * Arrastar um cartão entre colunas com mouse, caneta ou dedo (segurando). O cartão segue
 * o ponteiro, a vaga se abre onde ele cairia, e ao soltar ele pousa nela. Colunas levam
 * `data-coluna`; cartões, `data-item`. Esc devolve ao lugar.
 */
export function useArrasto<T extends { id: string }, C extends string>({ aceita, aoSoltar }: { aceita: (item: T, coluna: C) => boolean; aoSoltar: (item: T, vaga: Vaga<C>) => void }) {
  const [pego, setPego] = useState<Pego<T, C> | null>(null);
  const voando = useRef<HTMLDivElement>(null);
  const ponto = useRef({ x: 0, y: 0, dx: 0, dy: 0, giro: 0 });
  const atual = useRef<Pego<T, C> | null>(null);
  const encerrar = useRef<(() => void) | null>(null);
  const regras = useRef({ aceita, aoSoltar });
  useLayoutEffect(() => {
    regras.current = { aceita, aoSoltar };
  });

  const mudar = useCallback((novo: Pego<T, C> | null) => {
    atual.current = novo;
    setPego(novo);
  }, []);

  const pintar = useCallback(() => {
    const { x, y, dx, dy, giro } = ponto.current;
    if (voando.current) voando.current.style.transform = `translate(${x - dx}px, ${y - dy}px) rotate(${giro}deg) scale(1.03)`;
  }, []);

  const procurarVaga = useCallback(() => {
    const p = atual.current;
    if (!p || p.pousando) return;
    const { x, y } = ponto.current;
    const coluna = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-coluna]");
    const nome = coluna?.dataset.coluna as C | undefined;
    let vaga = p.casa;
    if (coluna && nome && nome !== p.casa.coluna && regras.current.aceita(p.item, nome)) {
      const cartoes = [...coluna.querySelectorAll<HTMLElement>("[data-item]")].filter((c) => c.dataset.item !== p.item.id && c.offsetParent);
      // Pelo lugar final de cada um, e não pelo de agora, que ainda pode estar em movimento.
      const topo = cartoes[0] ? (cartoes[0].offsetParent as HTMLElement).getBoundingClientRect().top : 0;
      vaga = { coluna: nome, indice: cartoes.filter((c) => topo + c.offsetTop + c.offsetHeight / 2 < y).length };
    }
    if (vaga.coluna !== p.vaga.coluna || vaga.indice !== p.vaga.indice) mudar({ ...p, vaga });
  }, [mudar]);

  const pegar = useCallback(
    (e: ToqueNoCartao<HTMLElement>, item: T, casa: Vaga<C>) => {
      if (e.button !== 0 || atual.current || (e.target as Element).closest("button")) return;
      const cartao = e.currentTarget;
      const dedo = e.pointerType === "touch";
      const id = e.pointerId;
      const inicio = { x: e.clientX, y: e.clientY };
      let quadro = 0;
      let espera: ReturnType<typeof setTimeout> | undefined;

      const comecar = () => {
        const r = cartao.getBoundingClientRect();
        ponto.current = { ...inicio, dx: inicio.x - r.left, dy: inicio.y - r.top, giro: 0 };
        document.documentElement.dataset.arrastando = "";
        mudar({ item, casa, vaga: casa, largura: r.width, pousando: false });
        if (dedo) navigator.vibrate?.(12);
        const rodar = () => {
          // Perto da borda da janela, a página rola sozinha.
          const { y } = ponto.current;
          const passo = y < BORDA_QUE_ROLA ? y - BORDA_QUE_ROLA : y > innerHeight - BORDA_QUE_ROLA ? y - innerHeight + BORDA_QUE_ROLA : 0;
          if (passo) {
            scrollBy(0, passo / 6);
            procurarVaga();
          }
          ponto.current.giro *= 0.88;
          pintar();
          quadro = requestAnimationFrame(rodar);
        };
        quadro = requestAnimationFrame(rodar);
      };
      const mover = (m: PointerEvent) => {
        if (m.pointerId !== id) return;
        if (!atual.current) {
          const longe = Math.hypot(m.clientX - inicio.x, m.clientY - inicio.y) > FOLGA_DO_CLIQUE;
          if (!longe) return;
          if (dedo) return terminar();
          comecar();
        }
        const p = ponto.current;
        if (!semMovimento()) p.giro = Math.max(-5, Math.min(5, p.giro + (m.clientX - p.x) * 0.12));
        p.x = m.clientX;
        p.y = m.clientY;
        pintar();
        procurarVaga();
      };
      const terminar = () => {
        clearTimeout(espera);
        cancelAnimationFrame(quadro);
        removeEventListener("pointermove", mover);
        removeEventListener("pointerup", soltar);
        removeEventListener("pointercancel", desistir);
        removeEventListener("keydown", teclar, true);
        removeEventListener("touchmove", segurarPagina);
        delete document.documentElement.dataset.arrastando;
        encerrar.current = null;
      };
      const soltar = (m: PointerEvent) => {
        if (m.pointerId !== id) return;
        const arrastava = atual.current;
        terminar();
        if (!arrastava) return;
        // O clique que vem depois de soltar não abre a ficha.
        const semClique = (c: MouseEvent) => {
          c.preventDefault();
          c.stopPropagation();
        };
        addEventListener("click", semClique, { capture: true, once: true });
        setTimeout(() => removeEventListener("click", semClique, true));
        const { vaga } = atual.current!;
        mudar({ ...atual.current!, pousando: true });
        if (vaga.coluna !== casa.coluna) regras.current.aoSoltar(item, vaga);
      };
      const desistir = () => {
        terminar();
        if (atual.current) mudar({ ...atual.current, vaga: casa, pousando: true });
      };
      const teclar = (t: KeyboardEvent) => {
        if (t.key !== "Escape" || !atual.current) return;
        t.preventDefault();
        t.stopPropagation();
        desistir();
      };
      const segurarPagina = (t: TouchEvent) => {
        if (atual.current) t.preventDefault();
      };

      addEventListener("pointermove", mover);
      addEventListener("pointerup", soltar);
      addEventListener("pointercancel", desistir);
      addEventListener("keydown", teclar, true);
      if (dedo) {
        addEventListener("touchmove", segurarPagina, { passive: false });
        espera = setTimeout(comecar, TOQUE_LONGO);
      }
      encerrar.current = terminar;
    },
    [mudar, pintar, procurarVaga],
  );

  // Aparece já no lugar certo; ao soltar, desliza até a vaga e some.
  const pousando = pego?.pousando ?? false;
  const idPego = pego?.item.id;
  useLayoutEffect(() => {
    if (!idPego) return;
    if (!pousando) return pintar();
    const vaga = document.querySelector<HTMLElement>(`[data-item="${idPego}"]`);
    const cartao = voando.current;
    if (!vaga?.offsetParent || !cartao || semMovimento()) return mudar(null);
    // A vaga pode estar deslizando: vale o lugar para onde ela vai.
    for (const a of vaga.getAnimations()) if (!(a instanceof CSSAnimation)) a.cancel();
    const r = vaga.getBoundingClientRect();
    const voo = cartao.animate([{ transform: cartao.style.transform }, { transform: `translate(${r.left}px, ${r.top}px) rotate(0deg) scale(1)` }], { duration: POUSO, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" });
    const fim = setTimeout(() => mudar(null), POUSO);
    return () => {
      clearTimeout(fim);
      voo.cancel();
    };
  }, [idPego, pousando, pintar, mudar]);

  useEffect(() => () => encerrar.current?.(), []);

  return { pego, pegar, voando };
}
