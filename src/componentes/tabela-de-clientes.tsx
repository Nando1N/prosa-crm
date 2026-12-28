"use client";

import { ArrowDown, ArrowUp, CalendarClock, CircleDot, FileUser, LayoutList, MessageCircle, Table2, UserRoundCog, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { estaAtiva } from "@/motor/funil";
import { dizerPassado, dizerRetorno, enderecoDaLista, type FiltrosDaLista, type LinhaDaLista, type Ordem, veiculoDaLinha } from "@/motor/lista-de-clientes";
import { formatarTelefone } from "@/motor/telefone";
import { AcaoEmVarios, type TipoDeAcao } from "./acao-em-varios";
import { Avatar, EtiquetaDaEtapa, EtiquetaDaTemperatura } from "./base";
import { EtiquetaDoMarcador } from "./marcadores";
import { type Acao, MenuDeAcoes } from "./menu-de-acoes";

export type Visao = "tabela" | "cartoes";
export const COOKIE_DA_VISAO = "visao-clientes";

/** Tabela ou cartões, no computador. No celular são sempre cartões. A escolha vale neste aparelho. */
export function EscolherVisao({ visao }: { visao: Visao }) {
  const [atual, setAtual] = useState(visao);
  const trocar = (nova: Visao) => {
    setAtual(nova);
    document.cookie = `${COOKIE_DA_VISAO}=${nova};path=/;max-age=31536000;samesite=lax`;
    document.getElementById("tabela-de-clientes")!.dataset.visao = nova;
  };
  return (
    <div className="escolher-visao" role="group" aria-label="Ver como">
      <button type="button" aria-pressed={atual === "tabela"} aria-label="Tabela" title="Tabela" onClick={() => trocar("tabela")}>
        <Table2 className="icone" aria-hidden />
      </button>
      <button type="button" aria-pressed={atual === "cartoes"} aria-label="Cartões" title="Cartões" onClick={() => trocar("cartoes")}>
        <LayoutList className="icone" aria-hidden />
      </button>
    </div>
  );
}

/** Título que ordena. O primeiro toque usa a ordem mais útil; no nome, o segundo inverte. */
function TituloQueOrdena({ filtros, rotulo, ordem, inversa }: { filtros: FiltrosDaLista; rotulo: string; ordem: Ordem; inversa?: Ordem }) {
  const direta = filtros.ordem === ordem;
  const ligada = direta || (inversa !== undefined && filtros.ordem === inversa);
  const descendo = !direta || ordem === "conversa";
  const Seta = descendo ? ArrowDown : ArrowUp;
  const proxima = direta ? (inversa ?? "recentes") : ligada ? "recentes" : ordem;
  return (
    <th scope="col" role="columnheader" aria-sort={ligada ? (descendo ? "descending" : "ascending") : "none"}>
      <Link href={enderecoDaLista({ ...filtros, ordem: proxima, pagina: 1 })} scroll={false} title={`Ordenar por ${rotulo.toLowerCase()}`}>
        {rotulo}
        {ligada && <Seta className="icone" aria-hidden />}
      </Link>
    </th>
  );
}

const Vazio = ({ children = "Não informado" }: { children?: string }) => <span className="vazio-na-linha">{children}</span>;

/**
 * RN-34: a página da lista. Uma marcação só: tabela no computador, cartões no celular.
 * Marcar vale para os clientes desta página, e a barra diz isso.
 */
export function TabelaDeClientes({
  clientes,
  filtros,
  total,
  hoje,
  visao,
  consultores,
  destinos,
}: {
  clientes: LinhaDaLista[];
  filtros: FiltrosDaLista;
  total: number;
  hoje: string;
  visao: Visao;
  /** O nome de cada consultor. Só o gestor recebe: é o que liga a coluna e a transferência. */
  consultores?: Record<string, string>;
  /** Para quem o gestor pode passar clientes. */
  destinos: { id: string; nome: string }[];
}) {
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const [janela, setJanela] = useState<{ tipo: TipoDeAcao; ids: string[] } | null>(null);
  const [recado, setRecado] = useState("");
  // Só conta o que ainda está na página: filtrar ou mudar de página desmarca o que saiu.
  const escolhidos = clientes.filter((c) => marcados.has(c.id));
  const todos = escolhidos.length === clientes.length;

  useEffect(() => {
    if (!recado) return;
    const relogio = setTimeout(() => setRecado(""), 7000);
    return () => clearTimeout(relogio);
  }, [recado]);

  const marcar = (id: string) =>
    setMarcados((antes) => {
      const novos = new Set(antes);
      if (!novos.delete(id)) novos.add(id);
      return novos;
    });
  const abrir = (tipo: TipoDeAcao, ids: string[]) => setJanela({ tipo, ids });

  const acoesDe = (c: LinhaDaLista): Acao[] => [
    { nome: "Abrir ficha", icone: <FileUser className="icone" aria-hidden />, href: `/clientes/${c.id}` },
    { nome: "Ver conversa", icone: <MessageCircle className="icone" aria-hidden />, href: `/clientes/${c.id}#conversa` },
    ...(estaAtiva(c.etapa)
      ? [
          { nome: "Mudar etapa", icone: <CircleDot className="icone" aria-hidden />, aoTocar: () => abrir("etapa", [c.id]) },
          { nome: "Marcar retorno", icone: <CalendarClock className="icone" aria-hidden />, aoTocar: () => abrir("retorno", [c.id]) },
        ]
      : []),
    ...(consultores ? [{ nome: "Passar para outro", icone: <UserRoundCog className="icone" aria-hidden />, aoTocar: () => abrir("consultor", [c.id]) }] : []),
  ];

  return (
    <>
      <table id="tabela-de-clientes" className="tabela-clientes" role="table" data-visao={visao} aria-label="Clientes" suppressHydrationWarning>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader" className="coluna-marcar">
              <label className="marcar">
                <input
                  type="checkbox"
                  checked={todos}
                  ref={(el) => {
                    if (el) el.indeterminate = escolhidos.length > 0 && !todos;
                  }}
                  onChange={() => setMarcados(todos ? new Set() : new Set(clientes.map((c) => c.id)))}
                  aria-label={todos ? "Desmarcar os desta página" : `Marcar os ${clientes.length} desta página`}
                />
              </label>
            </th>
            <TituloQueOrdena filtros={filtros} rotulo="Cliente" ordem="nome" inversa="nome_za" />
            <th scope="col" role="columnheader" className="coluna-telefone">
              WhatsApp
            </th>
            <TituloQueOrdena filtros={filtros} rotulo="Etapa" ordem="etapa" />
            <TituloQueOrdena filtros={filtros} rotulo="Temperatura" ordem="temperatura" />
            <TituloQueOrdena filtros={filtros} rotulo="Último contato" ordem="conversa" />
            <TituloQueOrdena filtros={filtros} rotulo="Próximo contato" ordem="contato" />
            {consultores && (
              <th scope="col" role="columnheader">
                Consultor
              </th>
            )}
            <th scope="col" role="columnheader">
              <span className="so-leitor">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {clientes.map((c) => {
            const retorno = c.proximoContatoEm ? dizerRetorno(c.proximoContatoEm, hoje) : null;
            return (
              <tr key={c.id} role="row" data-marcado={marcados.has(c.id) || undefined}>
                <td role="cell" className="coluna-marcar">
                  <label className="marcar">
                    <input type="checkbox" checked={marcados.has(c.id)} onChange={() => marcar(c.id)} aria-label={`Marcar ${c.nome}`} />
                  </label>
                </td>
                <td role="cell" className="celula-cliente">
                  <Avatar nome={c.nome} />
                  <div>
                    <Link href={`/clientes/${c.id}`}>{c.nome}</Link>
                    <span className="suave">{[veiculoDaLinha(c), c.cidade].filter(Boolean).join(" · ") || "Sem veículo ainda"}</span>
                    {c.marcadores.length > 0 && (
                      <span className="marcadores-da-linha">
                        {c.marcadores.slice(0, 2).map((m) => (
                          <EtiquetaDoMarcador key={m.id} marcador={m} />
                        ))}
                        {c.marcadores.length > 2 && (
                          <span className="marcador" title={c.marcadores.slice(2).map((m) => m.nome).join(", ")}>
                            +{c.marcadores.length - 2}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </td>
                <td role="cell" className="coluna-telefone" data-rotulo="WhatsApp" data-vazio={c.telefone ? undefined : ""}>
                  {c.telefone ? <span className="telefone">{formatarTelefone(c.telefone)}</span> : <Vazio />}
                </td>
                <td role="cell" className="celula-etapa">
                  <EtiquetaDaEtapa etapa={c.etapa} />
                </td>
                <td role="cell" className="celula-temperatura">
                  <EtiquetaDaTemperatura temperatura={c.temperatura} />
                </td>
                <td role="cell" data-rotulo="Último contato">
                  <span>
                    {c.ultimaConversaEm ? dizerPassado(c.ultimaConversaEm, hoje) : <Vazio>Nenhum ainda</Vazio>}
                    {c.esfriando && <span className="etiqueta esfriando">Esfriando</span>}
                  </span>
                </td>
                <td role="cell" data-rotulo="Próximo contato" data-vazio={retorno || estaAtiva(c.etapa) ? undefined : ""}>
                  {retorno ? <span className={`retorno-${retorno.tom}`}>{[retorno.texto, c.proximoContatoHora].filter(Boolean).join(", ")}</span> : <Vazio>{estaAtiva(c.etapa) ? "Sem data" : "Encerrado"}</Vazio>}
                </td>
                {consultores && (
                  <td role="cell" className="celula-consultor" data-rotulo="Consultor">
                    {consultores[c.consultorId] ?? <Vazio />}
                  </td>
                )}
                <td role="cell" className="celula-acoes">
                  <MenuDeAcoes rotulo={`Ações de ${c.nome}`} acoes={acoesDe(c)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {escolhidos.length > 0 && (
        <div className="barra-de-varios" role="region" aria-label="Ações para os marcados">
          <p role="status">
            <strong>{escolhidos.length}</strong> {escolhidos.length === 1 ? "marcado" : "marcados"}
            {total > clientes.length && <small>só nesta página</small>}
          </p>
          <button type="button" className="botao claro pequeno" onClick={() => abrir("etapa", escolhidos.map((c) => c.id))}>
            <CircleDot className="icone" aria-hidden />
            Etapa
          </button>
          <button type="button" className="botao claro pequeno" onClick={() => abrir("retorno", escolhidos.map((c) => c.id))}>
            <CalendarClock className="icone" aria-hidden />
            Retorno
          </button>
          {consultores && (
            <button type="button" className="botao claro pequeno" onClick={() => abrir("consultor", escolhidos.map((c) => c.id))}>
              <UserRoundCog className="icone" aria-hidden />
              Consultor
            </button>
          )}
          <button type="button" className="botao-fechar" onClick={() => setMarcados(new Set())} aria-label="Desmarcar todos">
            <X className="icone" aria-hidden />
          </button>
        </div>
      )}

      {janela && (
        <AcaoEmVarios
          tipo={janela.tipo}
          clientes={clientes.filter((c) => janela.ids.includes(c.id))}
          consultores={destinos}
          hoje={hoje}
          aoFechar={() => setJanela(null)}
          aoConcluir={(texto) => {
            setJanela(null);
            setMarcados(new Set());
            setRecado(texto);
          }}
        />
      )}
      <div className="aviso-curto" role="status" data-aberto={recado ? "" : undefined}>
        {recado}
      </div>
    </>
  );
}
