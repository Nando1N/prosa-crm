import { CalendarClock, CircleDollarSign, Clock3, FileText, Percent, TrendingUp, UserPlus } from "lucide-react";
import Link from "next/link";
import { ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, type MotivoPerda } from "@/motor/funil";
import { textoDoTempo, type Atingimento, type Painel, type TipoDePeriodo } from "@/motor/paineis";

const PERIODOS: { tipo: TipoDePeriodo; rotulo: string }[] = [
  { tipo: "mes", rotulo: "Este mês" },
  { tipo: "30d", rotulo: "30 dias" },
  { tipo: "90d", rotulo: "90 dias" },
];

const DIA_E_MES = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const diaCurto = (dia: string) => DIA_E_MES.format(new Date(`${dia}T12:00:00Z`));

export function EscolherPeriodo({ atual, base }: { atual: TipoDePeriodo; base: string }) {
  return (
    <nav className="periodos" aria-label="Período">
      {PERIODOS.map((p) => (
        <Link key={p.tipo} href={p.tipo === "mes" ? base : `${base}?periodo=${p.tipo}`} aria-current={p.tipo === atual ? "page" : undefined}>
          {p.rotulo}
        </Link>
      ))}
    </nav>
  );
}

/** Meta com barra: o número sempre escrito, a barra só reforça. */
export function BarraDaMeta({ rotulo, resultado, meta }: { rotulo: string; resultado: number; meta: Atingimento }) {
  if (!meta) return null;
  const largura = Math.min(meta.atingimento, 100);
  return (
    <div className="meta">
      <div className="meta-texto">
        <span>{rotulo}</span>
        <strong>
          {resultado} de {meta.alvo} · {meta.atingimento}%
        </strong>
      </div>
      <div className="meta-trilho" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={meta.alvo} aria-valuenow={resultado} aria-valuetext={`${resultado} de ${meta.alvo}`}>
        <span className={meta.atingimento >= 100 ? "meta-cheia" : ""} style={{ width: `${largura}%` }} />
      </div>
    </div>
  );
}

/** Barras verticais de uma série só, com o valor escrito em cima de cada barra. */
function BarrasPorSemana({ titulo, id, semanas, valor }: { titulo: string; id: string; semanas: Painel["semanas"]; valor: (s: Painel["semanas"][number]) => number }) {
  const maior = Math.max(1, ...semanas.map(valor));
  const total = semanas.reduce((t, s) => t + valor(s), 0);
  return (
    <figure className="grafico" aria-labelledby={id}>
      <figcaption id={id}>
        {titulo} <span className="suave">· {total} no período</span>
      </figcaption>
      <ol className="barras-v">
        {semanas.map((s) => (
          <li key={s.inicio} title={`Semana de ${diaCurto(s.inicio)}: ${valor(s)}`}>
            <span className="barras-v-valor">{valor(s)}</span>
            <span className="barras-v-barra" style={{ height: `${(valor(s) / maior) * 100}%` }} aria-hidden />
            <span className="barras-v-rotulo">{diaCurto(s.inicio)}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Barras deitadas, uma série, rótulo e número sempre escritos. */
function BarrasDeitadas({ itens, vazio }: { itens: { rotulo: string; total: number }[]; vazio: string }) {
  if (itens.every((i) => i.total === 0)) return <p className="suave">{vazio}</p>;
  const maior = Math.max(1, ...itens.map((i) => i.total));
  return (
    <ul className="barras-h">
      {itens.map((i) => (
        <li key={i.rotulo}>
          <span className="barras-h-rotulo">{i.rotulo}</span>
          <span className="barras-h-trilho" aria-hidden>
            <span style={{ width: `${(i.total / maior) * 100}%` }} />
          </span>
          <strong>{i.total}</strong>
        </li>
      ))}
    </ul>
  );
}

export function NumerosDoPainel({ p, periodo }: { p: Painel; periodo: TipoDePeriodo }) {
  return (
    <>
      <ul className="numeros-painel" aria-label="Números do período">
        <li className="numero">
          <UserPlus className="icone" aria-hidden />
          <strong>{p.leads}</strong>
          <span>{p.leads === 1 ? "lead recebido" : "leads recebidos"}</span>
        </li>
        <li className="numero">
          <FileText className="icone" aria-hidden />
          <strong>{p.propostas}</strong>
          <span>{p.propostas === 1 ? "proposta enviada" : "propostas enviadas"}</span>
        </li>
        <li className="numero">
          <CircleDollarSign className="icone" aria-hidden />
          <strong>{p.vendas}</strong>
          <span>{p.vendas === 1 ? "venda" : "vendas"}</span>
        </li>
        <li className="numero">
          <Percent className="icone" aria-hidden />
          <strong>{p.conversao === null ? "–" : `${p.conversao}%`}</strong>
          <span>conversão {p.conversao === null ? "(nenhuma decisão ainda)" : `(${p.vendas} de ${p.vendas + p.perdidos} decididos)`}</span>
        </li>
        <li className="numero">
          <Clock3 className="icone" aria-hidden />
          <strong>{textoDoTempo(p.primeiraRespostaMinutos)}</strong>
          <span>até a primeira resposta {p.respondidos ? `(mediana de ${p.respondidos})` : ""}</span>
        </li>
        <li className="numero">
          <CalendarClock className="icone" aria-hidden />
          <strong className={p.atrasados ? "numero-alerta" : ""}>{p.atrasados}</strong>
          <span>{p.atrasados === 1 ? "retorno atrasado agora" : "retornos atrasados agora"}</span>
        </li>
      </ul>
      {periodo === "mes" && (
        <p className="previsao">
          <TrendingUp className="icone" aria-hidden />
          <span>
            <strong>Previsão do mês: cerca de {p.previsao} {p.previsao === 1 ? "venda" : "vendas"}.</strong> Estimativa: as vendas feitas mais os {p.ativos} clientes ativos, cada um pela chance da etapa.
          </span>
        </p>
      )}
    </>
  );
}

export function GraficosDoPainel({ p }: { p: Painel }) {
  return (
    <div className="painel-grade">
      <section className="cartao" aria-labelledby="titulo-semanas">
        <h2 id="titulo-semanas">Por semana</h2>
        <BarrasPorSemana titulo="Leads recebidos" id="grafico-leads" semanas={p.semanas} valor={(s) => s.leads} />
        <BarrasPorSemana titulo="Vendas" id="grafico-vendas" semanas={p.semanas} valor={(s) => s.vendas} />
      </section>

      <section className="cartao" aria-labelledby="titulo-funil-agora">
        <h2 id="titulo-funil-agora">Funil agora</h2>
        <BarrasDeitadas itens={p.funil.map((f) => ({ rotulo: ROTULO_ETAPA[f.etapa], total: f.total }))} vazio="Nenhum cliente ativo." />
        <h3>Por que perdemos</h3>
        <BarrasDeitadas
          itens={p.motivosDePerda.map((m) => ({ rotulo: ROTULO_MOTIVO_PERDA[m.motivo as MotivoPerda] ?? m.motivo, total: m.total }))}
          vazio="Nenhuma perda no período."
        />
        <h3>Objeções mais comuns</h3>
        <BarrasDeitadas itens={p.objecoes.map((o) => ({ rotulo: o.objecao, total: o.total }))} vazio="Nenhuma objeção anotada nas fichas." />
      </section>
    </div>
  );
}
