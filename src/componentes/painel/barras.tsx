import Link from "next/link";
import { type MotivoPerda, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import type { Atingimento, Painel } from "@/motor/paineis";
import { Cartao } from "../base";

/** Meta com barra: o número sempre escrito, a barra só reforça. */
export function BarraDaMeta({ rotulo, resultado, meta }: { rotulo: string; resultado: number; meta: Atingimento }) {
  if (!meta) return null;
  return (
    <div className="meta">
      <div className="meta-texto">
        <span>{rotulo}</span>
        <strong>
          {resultado} de {meta.alvo} · {meta.atingimento}%
        </strong>
      </div>
      <div
        className="meta-trilho"
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={meta.alvo}
        aria-valuenow={Math.min(resultado, meta.alvo)}
        aria-valuetext={`${resultado} de ${meta.alvo}`}
      >
        <span className={meta.atingimento >= 100 ? "meta-cheia" : undefined} style={{ width: `${Math.min(meta.atingimento, 100)}%` }} />
      </div>
    </div>
  );
}

type Barra = { rotulo: string; total: number; href?: string };

/** Barras deitadas, uma série, rótulo e número sempre escritos. Com `href`, o rótulo leva aos clientes. */
function BarrasDeitadas({ itens, vazio }: { itens: Barra[]; vazio: string }) {
  if (itens.every((i) => i.total === 0)) return <p className="suave">{vazio}</p>;
  const maior = Math.max(1, ...itens.map((i) => i.total));
  return (
    <ul className="barras-h">
      {itens.map((i) => (
        <li key={i.rotulo}>
          <span className="barras-h-rotulo">{i.href ? <Link href={i.href}>{i.rotulo}</Link> : i.rotulo}</span>
          <span className="barras-h-trilho" aria-hidden>
            <span style={{ width: `${(i.total / maior) * 100}%` }} />
          </span>
          <strong>{i.total}</strong>
        </li>
      ))}
    </ul>
  );
}

/** Onde a carteira está agora e por que as vendas se perdem. */
export function ResumoDaCarteira({ p, consultorId }: { p: Painel; consultorId?: string }) {
  const doConsultor = consultorId ? `&consultor=${consultorId}` : "";
  return (
    <div className="painel-grade tres">
      <Cartao titulo="Funil agora">
        <BarrasDeitadas itens={p.funil.map((f) => ({ rotulo: ROTULO_ETAPA[f.etapa], total: f.total, href: `/clientes?etapa=${f.etapa}${doConsultor}` }))} vazio="Nenhum cliente ativo." />
      </Cartao>
      <Cartao titulo="Por que perdemos">
        <BarrasDeitadas
          itens={p.motivosDePerda.map((m) => ({ rotulo: ROTULO_MOTIVO_PERDA[m.motivo as MotivoPerda] ?? m.motivo, total: m.total }))}
          vazio="Nenhuma perda no período."
        />
      </Cartao>
      <Cartao titulo="Objeções nas fichas">
        <BarrasDeitadas itens={p.objecoes.map((o) => ({ rotulo: o.objecao, total: o.total }))} vazio="Nenhuma objeção anotada nas fichas." />
      </Cartao>
    </div>
  );
}
