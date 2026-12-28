"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ETAPAS, ROTULO_ETAPA, ROTULO_TEMPERATURA, TEMPERATURAS } from "@/motor/funil";
import { enderecoDaLista, type FiltrosDaLista, ORDENS, ROTULO_ORDEM, ROTULO_SITUACAO, SITUACOES } from "@/motor/lista-de-clientes";
import { Pontos } from "./marca";

const ESPERA_DA_BUSCA = 300;
type Pessoa = { id: string; nome: string };
type NomeDoFiltro = "etapa" | "temperatura" | "situacao" | "consultor" | "ordem";

/** Busca e filtros da lista. Tudo mora no endereço: voltar, guardar e compartilhar funcionam. */
export function FiltrosDeClientes({ filtros, pessoas, total }: { filtros: FiltrosDaLista; pessoas: Pessoa[]; total: number }) {
  const rota = useRouter();
  const [carregando, iniciar] = useTransition();
  const [aberto, setAberto] = useState(false);
  const busca = useRef<HTMLInputElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  // Limpar ou voltar muda o endereço por fora: o campo acompanha, menos enquanto a pessoa digita.
  useEffect(() => {
    if (busca.current && document.activeElement !== busca.current) busca.current.value = filtros.q;
  }, [filtros.q]);

  const ir = (mudanca: Partial<Record<keyof FiltrosDaLista, string>>) => {
    clearTimeout(espera.current);
    const novo = { ...filtros, q: busca.current?.value.trim() ?? filtros.q, ...mudanca, pagina: 1 } as FiltrosDaLista;
    iniciar(() => rota.replace(enderecoDaLista(novo), { scroll: false }));
  };

  const escolhas: { nome: NomeDoFiltro; rotulo: string; todos?: string; opcoes: Pessoa[] }[] = [
    { nome: "etapa", rotulo: "Etapa", todos: "Todas", opcoes: ETAPAS.map((id) => ({ id, nome: ROTULO_ETAPA[id] })) },
    { nome: "temperatura", rotulo: "Temperatura", todos: "Todas", opcoes: TEMPERATURAS.map((id) => ({ id, nome: ROTULO_TEMPERATURA[id] })) },
    { nome: "situacao", rotulo: "Situação", todos: "Todas", opcoes: SITUACOES.map((id) => ({ id, nome: ROTULO_SITUACAO[id] })) },
    ...(pessoas.length ? [{ nome: "consultor" as const, rotulo: "Consultor", todos: "Todos", opcoes: pessoas }] : []),
    { nome: "ordem", rotulo: "Ordenar por", opcoes: ORDENS.map((id) => ({ id, nome: ROTULO_ORDEM[id] })) },
  ];
  const ativos = escolhas.flatMap((e) => {
    const valor = e.nome === "ordem" ? "" : filtros[e.nome];
    return valor ? [{ nome: e.nome, rotulo: e.opcoes.find((o) => o.id === valor)?.nome ?? "Consultor" }] : [];
  });

  return (
    <search className="filtros-de-clientes" aria-busy={carregando || undefined}>
      <div className="busca-e-botao">
        <label className="busca">
          <Search className="icone" aria-hidden />
          <input
            ref={busca}
            type="search"
            aria-label="Buscar por nome, telefone, cidade, veículo ou objeção"
            placeholder="Nome, telefone, veículo…"
            defaultValue={filtros.q}
            maxLength={60}
            autoComplete="off"
            onChange={() => {
              clearTimeout(espera.current);
              espera.current = setTimeout(() => ir({}), ESPERA_DA_BUSCA);
            }}
            onKeyDown={(e) => e.key === "Enter" && ir({})}
          />
        </label>
        <button type="button" className="botao claro abrir-filtros" aria-expanded={aberto} aria-controls="filtros-da-lista" onClick={() => setAberto(!aberto)}>
          <SlidersHorizontal className="icone" aria-hidden />
          Filtros{ativos.length > 0 && ` (${ativos.length})`}
        </button>
      </div>
      <div id="filtros-da-lista" className={aberto ? "filtros aberto" : "filtros"}>
        {escolhas.map((e) => (
          <label key={e.nome} className="campo">
            <span>{e.rotulo}</span>
            <select value={filtros[e.nome]} onChange={(x) => ir({ [e.nome]: x.target.value })}>
              {e.todos && <option value="">{e.todos}</option>}
              {e.opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="resultado-da-lista">
        <p className="suave" role="status">
          {carregando ? (
            <>
              Buscando
              <Pontos />
            </>
          ) : total === 1 ? (
            "1 cliente"
          ) : (
            `${total} clientes`
          )}
        </p>
        {ativos.map((a) => (
          <button key={a.nome} type="button" className="filtro-ativo" onClick={() => ir({ [a.nome]: "" })} aria-label={`Tirar o filtro ${a.rotulo}`}>
            {a.rotulo}
            <X className="icone" aria-hidden />
          </button>
        ))}
        {(ativos.length > 0 || filtros.q) && (
          <Link href="/clientes" className="limpar-filtros" onClick={() => busca.current && (busca.current.value = "")}>
            Limpar tudo
          </Link>
        )}
      </div>
    </search>
  );
}
