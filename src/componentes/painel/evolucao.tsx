"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import type { PontoDaEvolucao } from "@/motor/paineis";
import { diaCurto, rotuloDaFatia } from "./datas-do-grafico";

const SERIES = [
  { chave: "leads", rotulo: "Leads" },
  { chave: "vendas", rotulo: "Vendas" },
] as const;

/** Um teto redondo para o eixo, sempre par, para o meio ser número inteiro. */
const tetoDoEixo = (maior: number) => Math.max(2, Math.ceil(maior / 2) * 2);

/**
 * Leads e vendas ao longo do período, num eixo só. O desenho estica com a tela; a
 * régua segue o dedo, o mouse ou as setas do teclado, e a tabela diz o mesmo em texto.
 */
export function Evolucao({ pontos, emCurso }: { pontos: PontoDaEvolucao[]; emCurso: boolean }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const ultimo = pontos.length - 1;
  const teto = tetoDoEixo(Math.max(...pontos.flatMap((p) => [p.leads, p.vendas])));
  const x = (i: number) => (ultimo === 0 ? 50 : (i / ultimo) * 100);
  const y = (valor: number) => 100 - (valor / teto) * 100;
  const atual = ativo === null ? null : pontos[ativo];
  const salto = Math.ceil(pontos.length / 6);

  const seguir = (e: PointerEvent<HTMLDivElement>) => {
    const area = e.currentTarget.getBoundingClientRect();
    const fracao = (e.clientX - area.left) / area.width;
    setAtivo(Math.min(ultimo, Math.max(0, Math.round(fracao * ultimo))));
  };
  const teclar = (e: KeyboardEvent) => {
    const i = ativo ?? ultimo;
    const destino = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: ultimo }[e.key];
    if (e.key === "Escape") setAtivo(null);
    if (destino === undefined) return;
    e.preventDefault();
    setAtivo(Math.min(ultimo, Math.max(0, destino)));
  };
  const porSemana = pontos.some((p) => p.inicio !== p.fim);
  const lido = pontos[ativo ?? ultimo]!;

  return (
    <figure className="evolucao">
      <ul className="legenda">
        {SERIES.map((s) => (
          <li key={s.chave} className={`serie-${s.chave}`}>
            {s.rotulo} <strong>{pontos.reduce((t, p) => t + p[s.chave], 0)}</strong>
          </li>
        ))}
      </ul>
      <div className="evolucao-quadro">
        <ol className="evolucao-eixo" aria-hidden>
          {[teto, teto / 2, 0].map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ol>
        <div
          className="evolucao-area"
          role="slider"
          tabIndex={0}
          aria-label="Evolução no período. Use as setas para andar pelas datas"
          aria-valuemin={0}
          aria-valuemax={Math.max(ultimo, 1)}
          aria-valuenow={ativo ?? ultimo}
          aria-valuetext={`${rotuloDaFatia(lido)}: ${lido.leads} leads, ${lido.vendas} vendas`}
          onPointerMove={seguir}
          onPointerDown={seguir}
          onPointerLeave={() => setAtivo(null)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAtivo(ultimo)}
          onBlur={() => setAtivo(null)}
          onKeyDown={teclar}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {[0, 50, 100].map((linha) => (
              <line key={linha} className="evolucao-grade" x1="0" x2="100" y1={linha} y2={linha} />
            ))}
            {SERIES.map((s) => (
              <polyline key={s.chave} className={`evolucao-linha serie-${s.chave}`} points={pontos.map((p, i) => `${x(i)},${y(p[s.chave])}`).join(" ")} />
            ))}
          </svg>
          {ativo !== null && <span className="evolucao-regua" style={{ left: `${x(ativo)}%` }} aria-hidden />}
          {SERIES.map((s) => {
            const i = ativo ?? ultimo;
            return <span key={s.chave} className={`evolucao-ponto serie-${s.chave}`} style={{ left: `${x(i)}%`, top: `${y(pontos[i]![s.chave])}%` }} aria-hidden />;
          })}
          {atual && ativo !== null && (
            <div className={x(ativo) > 55 ? "evolucao-dica esquerda" : "evolucao-dica"} style={{ left: `${x(ativo)}%` }} aria-hidden>
              <span>{rotuloDaFatia(atual)}</span>
              {SERIES.map((s) => (
                <span key={s.chave} className={`serie-${s.chave}`}>
                  <strong>{atual[s.chave]}</strong> {s.rotulo.toLowerCase()}
                </span>
              ))}
            </div>
          )}
        </div>
        <ol className="evolucao-datas" aria-hidden>
          {pontos.map((p, i) =>
            i % salto === 0 ? (
              <li key={p.inicio} style={{ left: `${x(i)}%` }}>
                {diaCurto(p.inicio)}
              </li>
            ) : null,
          )}
        </ol>
      </div>
      {porSemana && (
        <p className="suave evolucao-nota">Um ponto por semana.{emCurso && " A última ainda não terminou."}</p>
      )}
      <details className="ver-tabela">
        <summary>Ver em tabela</summary>
        <div className="tabela-rolavel" tabIndex={0} role="region" aria-label="Evolução em tabela">
          <table className="tabela compacta">
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Leads</th>
                <th scope="col">Vendas</th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((p) => (
                <tr key={p.inicio}>
                  <th scope="row">{rotuloDaFatia(p)}</th>
                  <td>{p.leads}</td>
                  <td>{p.vendas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
