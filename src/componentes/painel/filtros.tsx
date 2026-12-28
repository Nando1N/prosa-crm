"use client";

import { CalendarDays, CalendarRange, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { type PeriodoEscolhido, ROTULO_PERIODO, TIPOS_DE_PERIODO } from "@/motor/periodos";
import { Avatar } from "../base";
import { Escolha } from "../escolha";
import { Pontos } from "../marca";
import { rotuloDaFatia } from "./datas-do-grafico";

type Filtro = { periodo: string; de?: string; ate?: string; consultor?: string };

function endereco(base: string, { periodo, de, ate, consultor }: Filtro) {
  const p = new URLSearchParams();
  if (periodo !== "mes") p.set("periodo", periodo);
  if (periodo === "livre" && de && ate) {
    p.set("de", de);
    p.set("ate", ate);
  }
  if (consultor) p.set("consultor", consultor);
  return p.size ? `${base}?${p}` : base;
}

/** Os filtros do painel, numa linha só e valendo para tudo que vem abaixo. Ficam no endereço: dá para guardar e compartilhar. */
export function FiltrosDoPainel({
  base,
  escolhido,
  hoje,
  consultores,
  consultor = "",
}: {
  base: string;
  escolhido: PeriodoEscolhido;
  hoje: string;
  consultores?: { id: string; nome: string }[];
  consultor?: string;
}) {
  const rota = useRouter();
  const datas = useRef<HTMLDetailsElement>(null);
  const [carregando, iniciar] = useTransition();
  const { tipo, periodo, anterior } = escolhido;
  const doPeriodo = { periodo: tipo, de: periodo.inicio, ate: periodo.fim };
  const ir = (filtro: Filtro) => iniciar(() => rota.push(endereco(base, filtro), { scroll: false }));

  return (
    <div className="filtros-do-painel" aria-busy={carregando || undefined}>
      <nav className="periodos" aria-label="Período">
        {TIPOS_DE_PERIODO.filter((t) => t !== "livre").map((t) => (
          <Link key={t} href={endereco(base, { periodo: t, consultor })} scroll={false} aria-current={t === tipo ? "page" : undefined}>
            {ROTULO_PERIODO[t]}
          </Link>
        ))}
      </nav>
      {/* No celular, uma lista no lugar da fileira que rola de lado: todos os períodos à vista, num toque. */}
      <div className="periodo-no-celular">
        <Escolha
          rotulo="Período"
          icone={<CalendarDays className="icone" aria-hidden />}
          opcoes={TIPOS_DE_PERIODO.filter((t) => t !== "livre").map((t) => ({ id: t, nome: ROTULO_PERIODO[t] }))}
          valor={tipo === "livre" ? "" : tipo}
          vazio="Datas escolhidas"
          aoEscolher={(t) => ir({ periodo: t, consultor })}
        />
      </div>
      <details className="escolher-datas" ref={datas} name="filtro">
        <summary className={tipo === "livre" ? "escolhido" : undefined}>
          <CalendarRange className="icone" aria-hidden />
          {tipo === "livre" ? rotuloDaFatia(periodo) : ROTULO_PERIODO.livre}
        </summary>
        <form
          key={`${periodo.inicio}${periodo.fim}`}
          className="cartao"
          onSubmit={(e) => {
            e.preventDefault();
            const campos = new FormData(e.currentTarget);
            const [a, b] = [String(campos.get("de")), String(campos.get("ate"))].sort();
            datas.current?.removeAttribute("open");
            ir({ periodo: "livre", de: a, ate: b, consultor });
          }}
        >
          <label className="campo">
            <span>De</span>
            <input type="date" name="de" required max={hoje} defaultValue={periodo.inicio} />
          </label>
          <label className="campo">
            <span>Até</span>
            <input type="date" name="ate" required max={hoje} defaultValue={periodo.fim} />
          </label>
          <button className="botao pequeno">Aplicar</button>
          <small className="suave">Até um ano de intervalo.</small>
        </form>
      </details>
      {consultores && (
        <Escolha
          estilo="filtro"
          rotulo="Consultor"
          buscar
          icone={<UserRound className="icone" aria-hidden />}
          opcoes={consultores.map((c) => ({ ...c, marca: <Avatar nome={c.nome} /> }))}
          valor={consultor}
          aoEscolher={(id) => ir({ ...doPeriodo, consultor: id })}
        />
      )}
      <p className="suave" role="status">
        {carregando ? (
          <>
            Calculando
            <Pontos />
          </>
        ) : (
          `${rotuloDaFatia(periodo)}, comparado com ${rotuloDaFatia(anterior)}`
        )}
      </p>
    </div>
  );
}
