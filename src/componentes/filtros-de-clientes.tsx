"use client";

import { ArrowUpDown, CalendarClock, CircleDot, Tag, Thermometer, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { type ContagemDosFiltros, enderecoDaLista, type FiltrosDaLista, filtrosAvancados, ORDENS, type RespostaDaLista, ROTULO_ORDEM, ROTULO_SITUACAO, SITUACOES, temFiltro } from "@/motor/lista-de-clientes";
import type { Marcador } from "@/motor/marcadores";
import { Avatar } from "./base";
import { CampoDeBusca } from "./campo-de-busca";
import { Escolha, type Opcao } from "./escolha";
import { MaisFiltros } from "./mais-filtros";
import { OPCOES_DE_ETAPA, OPCOES_DE_TEMPERATURA } from "./icones-do-funil";

const ESPERA_DA_BUSCA = 300;
type NomeDoFiltro = keyof ContagemDosFiltros | "marcador";

/** Busca e filtros da lista. Tudo mora no endereço: voltar, guardar e compartilhar funcionam. */
export function FiltrosDeClientes({
  filtros,
  pessoas,
  marcadores,
  resposta: { total, contagem, cidades, modelos, marcadores: comMarcador },
  children,
}: {
  filtros: FiltrosDaLista;
  pessoas: { id: string; nome: string }[];
  marcadores: Marcador[];
  resposta: Pick<RespostaDaLista, "total" | "contagem" | "cidades" | "modelos" | "marcadores">;
  /** O que fica ao lado do total: a escolha entre tabela e cartões. */
  children?: ReactNode;
}) {
  const rota = useRouter();
  const [carregando, iniciar] = useTransition();
  const [texto, setTexto] = useState(filtros.q);
  // Limpar ou voltar muda o endereço por fora: o campo acompanha.
  const [doEndereco, setDoEndereco] = useState(filtros.q);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  if (doEndereco !== filtros.q) {
    setDoEndereco(filtros.q);
    if (filtros.q !== texto.trim() && !carregando) setTexto(filtros.q);
  }

  const ir = (mudanca: Partial<Record<keyof FiltrosDaLista, string | number>>) => {
    clearTimeout(espera.current);
    const novo = { ...filtros, q: texto.trim(), ...mudanca, pagina: 1 } as FiltrosDaLista;
    iniciar(() => rota.replace(enderecoDaLista(novo), { scroll: false }));
  };

  const escolhas: { nome: NomeDoFiltro; rotulo: string; icone: typeof CircleDot; opcoes: Opcao[] }[] = [
    { nome: "etapa", rotulo: "Etapa", icone: CircleDot, opcoes: OPCOES_DE_ETAPA },
    { nome: "temperatura", rotulo: "Temperatura", icone: Thermometer, opcoes: OPCOES_DE_TEMPERATURA },
    { nome: "situacao", rotulo: "Situação", icone: CalendarClock, opcoes: SITUACOES.map((id) => ({ id, nome: ROTULO_SITUACAO[id] })) },
  ];
  if (pessoas.length) escolhas.push({ nome: "consultor", rotulo: "Consultor", icone: UserRound, opcoes: pessoas.map((p) => ({ ...p, marca: <Avatar nome={p.nome} /> })) });
  if (marcadores.length) escolhas.push({ nome: "marcador", rotulo: "Marcador", icone: Tag, opcoes: marcadores.map((m) => ({ id: m.id, nome: m.nome })) });
  const totais: Record<NomeDoFiltro, Record<string, number>> = { ...contagem, marcador: comMarcador };
  const avancados = filtrosAvancados(filtros);

  return (
    <search className="filtros-de-clientes" aria-busy={carregando || undefined}>
      <CampoDeBusca
        rotulo="Buscar por nome, telefone, e-mail, placa, cidade, veículo ou objeção"
        placeholder="Buscar por nome, telefone, placa…"
        value={texto}
        buscando={carregando}
        aoMudar={(t) => {
          setTexto(t);
          clearTimeout(espera.current);
          espera.current = setTimeout(() => ir({ q: t.trim() }), t ? ESPERA_DA_BUSCA : 0);
        }}
        onKeyDown={(e) => e.key === "Enter" && ir({})}
      />
      <div className="linha-de-filtros">
        {escolhas.map(({ nome, rotulo, icone: Icone, opcoes }) => (
          <Escolha
            key={nome}
            estilo="filtro"
            rotulo={rotulo}
            icone={<Icone className="icone" aria-hidden />}
            buscar={nome === "consultor"}
            opcoes={opcoes.map((o) => ({ ...o, total: totais[nome][o.id] ?? 0 }))}
            valor={filtros[nome]}
            aoEscolher={(id) => ir({ [nome]: id })}
          />
        ))}
        <MaisFiltros filtros={filtros} ligados={avancados.length} cidades={cidades} modelos={modelos} aoAplicar={ir} />
      </div>
      {avancados.length > 0 && (
        <ul className="filtros-ligados" aria-label="Mais filtros ligados">
          {avancados.map(({ rotulo, tirar }) => (
            <li key={rotulo}>
              <button type="button" onClick={() => ir(tirar)} aria-label={`Tirar o filtro ${rotulo}`}>
                {rotulo}
                <X className="icone" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="resultado-da-lista">
        <p role="status">
          <strong>{total.toLocaleString("pt-BR")}</strong> {total === 1 ? "cliente" : "clientes"}
        </p>
        {temFiltro(filtros) && (
          <Link href={enderecoDaLista({ ordem: filtros.ordem, por: filtros.por })} className="limpar-filtros" onClick={() => setTexto("")}>
            Limpar tudo
          </Link>
        )}
        <Escolha
          estilo="campo"
          rotulo="Ordenar por"
          icone={<ArrowUpDown className="icone" aria-hidden />}
          opcoes={ORDENS.map((id) => ({ id, nome: ROTULO_ORDEM[id] }))}
          valor={filtros.ordem}
          aoEscolher={(id) => ir({ ordem: id })}
        />
        {children}
      </div>
    </search>
  );
}
