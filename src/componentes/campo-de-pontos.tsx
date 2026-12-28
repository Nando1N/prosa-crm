"use client";

import { useEffect, useRef } from "react";
import { BALAO, PONTOS } from "./marca";
import { observarTema } from "./tema";

/**
 * O fundo da marca: uma grade de pontos onde balões de conversa se formam, "digitam" e
 * somem. `conversa` mantém o diálogo andando e segue o mouse (tela de entrar). Sem ela,
 * um balão se desenha uma vez e o fundo para, para não disputar com o trabalho.
 *
 * Quem pede menos movimento recebe o desenho pronto e parado. Elementos com `data-calma`
 * apagam os pontos atrás deles, para o texto continuar legível.
 */

type Fala = {
  resposta: boolean;
  inicio: number;
  /** Os pontos da grade que formam o balão. */
  pontos: { i: number; atraso: number; sumico: number }[];
  /** Os três pontos do símbolo, que "digitam". */
  digitos: { x: number; y: number; raio: number; calma: number }[];
};

const PASSO = { conversa: 16, parado: 12 };
const DESENHAR = 1000;
const DURACAO = 6400;
const INTERVALO = { larga: 2100, estreita: 3800 };
/** Onde cada balão nasce, em fração da área, nos vãos entre o texto e o formulário. */
const LUGARES = {
  larga: [
    { x: 0.4, y: 0.06 },
    { x: 0.76, y: -0.06 },
    { x: 0.37, y: 0.5 },
    { x: 0.7, y: 0.74 },
    { x: 0.2, y: -0.12 },
  ],
  estreita: [
    { x: 0.52, y: -0.03 },
    { x: 0.06, y: 0.82 },
  ],
};

const limitar = (v: number) => Math.min(1, Math.max(0, v));
const suavizar = (v: number) => 1 - (1 - v) ** 3;

export function CampoDePontos({ conversa = false, parado = false }: { conversa?: boolean; parado?: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const pausa = useRef(parado);
  const acordar = useRef<() => void>(undefined);
  useEffect(() => {
    pausa.current = parado;
    if (!parado) acordar.current?.();
  }, [parado]);

  useEffect(() => {
    const canvas = tela.current;
    const area = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !area || !ctx) return;

    const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A variável guarda os dois temas; só a cor já aplicada a um elemento diz qual deles vale agora.
    const tinta = (variavel: string) => {
      canvas.style.color = `var(${variavel})`;
      return getComputedStyle(canvas).color;
    };
    const lerCores = () => ({ base: tinta("--ponto"), fala: tinta("--laranja"), resposta: tinta("--ponto-claro") });
    let cor = lerCores();
    const forma = new Path2D(BALAO);
    const passo = conversa ? PASSO.conversa : PASSO.parado;
    const mouse = { x: -999, y: -999 };

    let largura = 0;
    let altura = 0;
    let xs = new Float32Array();
    let ys = new Float32Array();
    let calma = new Float32Array();
    let falas: Fala[] = [];
    let turno = 0;
    let proxima = 0;
    let quadro = 0;
    let relogio = 0;
    let anterior = 0;

    /** Quais pontos da grade caem dentro do balão, e em que ordem aparecem: da ponta para fora. */
    const criarFala = (x: number, y: number, tamanho: number, resposta: boolean, inicio: number): Fala => {
      // O teste do desenho segue a escala da pintura: aqui ele se faz sem escala nenhuma.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const escala = tamanho / 267;
      const pontos: Fala["pontos"] = [];
      for (let i = 0; i < xs.length; i++) {
        let px = (xs[i]! - x) / escala;
        const py = (ys[i]! - y) / escala;
        if (px < 0 || px > 267 || py < 0 || py > 236) continue;
        if (resposta) px = 267 - px;
        if (!ctx.isPointInPath(forma, px, py)) continue;
        pontos.push({ i, atraso: Math.hypot(px, py - 236) / 340, sumico: Math.random() });
      }
      const colunas = Math.ceil(largura / passo);
      const digitos = PONTOS.map((cx) => {
        const dx = x + (resposta ? 267 - cx : cx) * escala;
        const dy = y + 92 * escala;
        const visivel = dx > 0 && dx < largura && dy > 0 && dy < altura;
        return { x: dx, y: dy, raio: 15 * escala, calma: visivel ? calma[Math.floor(dy / passo) * colunas + Math.floor(dx / passo)]! : 0 };
      });
      return { resposta, inicio, pontos, digitos };
    };

    const medir = () => {
      const caixa = area.getBoundingClientRect();
      const nitidez = Math.min(devicePixelRatio || 1, 2);
      largura = caixa.width;
      altura = caixa.height;
      canvas.width = largura * nitidez;
      canvas.height = altura * nitidez;
      const colunas = Math.ceil(largura / passo);
      const linhas = Math.ceil(altura / passo);
      xs = new Float32Array(colunas * linhas);
      ys = new Float32Array(colunas * linhas);
      calma = new Float32Array(colunas * linhas).fill(1);
      const quietos = [...area.querySelectorAll("[data-calma]")].map((e) => e.getBoundingClientRect());
      for (let i = 0; i < xs.length; i++) {
        xs[i] = (i % colunas) * passo + passo / 2;
        ys[i] = Math.floor(i / colunas) * passo + passo / 2;
        for (const q of quietos) {
          const dx = Math.max(q.left - caixa.left - xs[i]!, 0, xs[i]! - (q.right - caixa.left));
          const dy = Math.max(q.top - caixa.top - ys[i]!, 0, ys[i]! - (q.bottom - caixa.top));
          calma[i] = Math.min(calma[i]!, limitar(Math.hypot(dx, dy) / 60));
        }
      }
      if (conversa) {
        falas = [];
        proxima = relogio;
      } else {
        // O balão entra no primeiro vão livre, da direita para a esquerda. Sem vão, fica só a grade.
        const tamanho = Math.min(altura * 1.25, 240);
        const ocupados = [...area.querySelectorAll("h1, p, .voltar, .botao, .avatar")].map((e) => {
          const texto = document.createRange();
          texto.selectNodeContents(e);
          return (e.matches(".botao, .avatar") ? e : texto).getBoundingClientRect();
        });
        const livre = (x: number) => ocupados.every((o) => x + tamanho + passo < o.left - caixa.left || x - passo > o.right - caixa.left);
        let x = largura - tamanho - passo;
        while (x > 0 && !livre(x)) x -= passo;
        falas = x > 0 ? [criarFala(x, (altura - tamanho * 0.88) / 2, tamanho, false, relogio)] : [];
      }
      pintar();
    };

    const falar = () => {
      const lugares = largura >= 960 ? LUGARES.larga : LUGARES.estreita;
      const l = lugares[turno % lugares.length]!;
      const tamanho = Math.min(460, Math.max(210, largura * 0.23));
      falas = falas.filter((f) => relogio - f.inicio < DURACAO);
      falas.push(criarFala(l.x * largura, l.y * altura, tamanho, turno % 2 === 1, relogio));
      turno++;
    };

    const pintar = () => {
      const nitidez = canvas.width / Math.max(largura, 1);
      ctx.setTransform(nitidez, 0, 0, nitidez, 0, 0);
      ctx.clearRect(0, 0, largura, altura);
      const raioBase = conversa ? 1.15 : 0.9;
      const raioCheio = passo * 0.34;

      const cheio = new Map<number, { raio: number; resposta: boolean }>();
      for (const f of falas) {
        const idade = relogio - f.inicio;
        const saida = conversa ? limitar((idade - (DURACAO - 1300)) / 1300) : 0;
        for (const p of f.pontos) {
          const entrada = suavizar(limitar((idade / DESENHAR - p.atraso) * 2.2));
          const resta = 1 - limitar((saida * 1.6 - p.sumico * 0.6) * 1.0);
          let raio = raioCheio * entrada * resta;
          raio *= calma[p.i]!;
          if (raio > raioBase && raio > (cheio.get(p.i)?.raio ?? 0)) {
            cheio.set(p.i, { raio, resposta: f.resposta });
          }
        }
      }

      const desenhar = (cheia: string, lista: Iterable<[number, number]>) => {
        ctx.fillStyle = cheia;
        ctx.beginPath();
        for (const [i, raio] of lista) {
          // Ponto miúdo vira quadradinho: a olho é igual, e desenhar milhares fica leve.
          if (raio < 1.8) {
            ctx.rect(xs[i]! - raio, ys[i]! - raio, raio * 2, raio * 2);
            continue;
          }
          ctx.moveTo(xs[i]! + raio, ys[i]!);
          ctx.arc(xs[i]!, ys[i]!, raio, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      const base: [number, number][] = [];
      for (let i = 0; i < xs.length; i++) {
        if (cheio.has(i)) continue;
        let raio = raioBase;
        if (conversa) {
          // Uma onda larga e lenta atravessa a grade, e o mouse levanta os pontos por perto.
          raio += 0.45 * Math.sin(xs[i]! / 170 + ys[i]! / 240 - relogio / 1500);
          const perto = limitar(1 - Math.hypot(xs[i]! - mouse.x, ys[i]! - mouse.y) / 150);
          raio += perto * perto * 3.6 * calma[i]!;
        }
        // Atrás do texto não há ponto nenhum.
        if (calma[i]! > 0.15) base.push([i, Math.max(0.4, raio * calma[i]!)]);
      }
      desenhar(cor.base, base);
      for (const resposta of [true, false]) {
        desenhar(resposta ? cor.resposta : cor.fala, [...cheio].filter(([, c]) => c.resposta === resposta).map(([i, c]) => [i, c.raio]));
      }

      for (const f of falas) {
        const idade = relogio - f.inicio;
        const presenca = suavizar(limitar((idade - DESENHAR * 0.5) / 400)) * (conversa ? 1 - limitar((idade - (DURACAO - 1000)) / 500) : 1);
        ctx.fillStyle = f.resposta ? cor.fala : cor.resposta;
        f.digitos.forEach((d, n) => {
          const pulso = conversa ? 0.8 + 0.2 * Math.sin(idade / 190 - n * 1.1) : 1;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.raio * presenca * pulso * d.calma, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    };

    const animar = (agora: number) => {
      relogio += Math.min(agora - anterior, 50);
      anterior = agora;
      if (conversa && relogio >= proxima) {
        falar();
        proxima = relogio + (largura >= 960 ? INTERVALO.larga : INTERVALO.estreita);
      }
      pintar();
      const acabou = !conversa && relogio > DESENHAR * 2;
      quadro = acabou || pausa.current || document.hidden ? 0 : requestAnimationFrame(animar);
    };
    const andar = () => {
      if (quadro || largura === 0 || semMovimento || pausa.current || document.hidden) return;
      anterior = performance.now();
      quadro = requestAnimationFrame(animar);
    };
    acordar.current = andar;

    const mover = (e: PointerEvent) => {
      const caixa = canvas.getBoundingClientRect();
      mouse.x = e.clientX - caixa.left;
      mouse.y = e.clientY - caixa.top;
    };
    const redimensionar = new ResizeObserver(() => {
      medir();
      if (semMovimento) {
        if (conversa) falas = [];
        relogio = DESENHAR * 2;
        if (conversa) falar();
        for (const f of falas) f.inicio = 0;
        pintar();
      }
      andar();
    });
    redimensionar.observe(area);
    const pararDeOlhar = observarTema(() => {
      cor = lerCores();
      pintar();
    });
    document.addEventListener("visibilitychange", andar);
    if (conversa) addEventListener("pointermove", mover, { passive: true });
    return () => {
      cancelAnimationFrame(quadro);
      quadro = 0;
      acordar.current = undefined;
      redimensionar.disconnect();
      pararDeOlhar();
      document.removeEventListener("visibilitychange", andar);
      removeEventListener("pointermove", mover);
    };
  }, [conversa]);

  return <canvas ref={tela} className="campo-de-pontos" aria-hidden />;
}
