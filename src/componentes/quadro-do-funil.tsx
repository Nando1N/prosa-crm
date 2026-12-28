"use client";

import { ArrowRightLeft, UserRound, X } from "lucide-react";
import Link from "next/link";
import { type DragEvent, startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { ETAPAS, type Etapa, estaAtiva, ROTULO_ETAPA, type Temperatura } from "@/motor/funil";
import { semAcento } from "@/motor/lista-de-clientes";
import { Avatar, EtiquetaDaTemperatura } from "./base";
import { CampoDeBusca } from "./campo-de-busca";
import { Escolha } from "./escolha";
import type { Acao } from "./formulario";
import { IconeDaEtapa } from "./icones-do-funil";
import { MudarEtapa } from "./mudar-etapa";

export type CartaoDoFunil = { id: string; nome: string; consultorId: string; detalhe: string; etapa: Etapa; temperatura: Temperatura; esfriando: boolean };
type AcaoDaEtapa = (id: string, ...resto: Parameters<Acao>) => ReturnType<Acao>;
type Aviso = { texto: string; erro?: boolean; desfazer?: { cliente: CartaoDoFunil; etapa: Etapa } };

/** Colunas compridas mostram os primeiros; o resto abre na lista de clientes. */
const MAXIMO_POR_COLUNA = 20;
const TEMPO_DO_AVISO = 6000;

function Cartao({ cliente, aoMover, ...arrasto }: { cliente: CartaoDoFunil; aoMover: () => void; onDragStart: (e: DragEvent) => void; onDragEnd: () => void }) {
  const ativo = estaAtiva(cliente.etapa);
  return (
    <li className="cartao-funil" draggable={ativo} {...arrasto}>
      <Link href={`/clientes/${cliente.id}`} draggable={false}>
        {cliente.nome}
      </Link>
      {ativo && (
        <button type="button" className="mover" onClick={aoMover} aria-label={`Mover ${cliente.nome} de etapa`} title="Mover de etapa">
          <ArrowRightLeft className="icone" aria-hidden />
        </button>
      )}
      {cliente.detalhe && <small className="suave">{cliente.detalhe}</small>}
      <span className="etiquetas">
        <EtiquetaDaTemperatura temperatura={cliente.temperatura} />
        {cliente.esfriando && <span className="etiqueta esfriando">Esfriando</span>}
      </span>
    </li>
  );
}

/**
 * RN-05 a RN-07: o funil que se mexe. No computador, arrastar; em qualquer tela, o botão
 * Mover. Entre etapas ativas a mudança é na hora, com Desfazer. Fechado e Perdido pedem
 * confirmação, e os clientes decididos só reabrem pela ficha.
 */
export function QuadroDoFunil({ clientes, pessoas, mudarEtapa }: { clientes: CartaoDoFunil[]; pessoas: { id: string; nome: string }[]; mudarEtapa: AcaoDaEtapa }) {
  const [todos, moverNaTela] = useOptimistic(clientes, (atual, m: { id: string; etapa: Etapa }) => atual.map((c) => (c.id === m.id ? { ...c, etapa: m.etapa } : c)));
  const [texto, setTexto] = useState("");
  const [consultor, setConsultor] = useState("");
  const termo = semAcento(texto.trim());
  const lista = todos.filter((c) => (!consultor || c.consultorId === consultor) && (!termo || semAcento(`${c.nome} ${c.detalhe}`).includes(termo)));
  const filtrado = termo !== "" || consultor !== "";
  const [visivel, setVisivel] = useState<Etapa>("novo");
  const [arrastado, setArrastado] = useState<CartaoDoFunil | null>(null);
  const [alvo, setAlvo] = useState<Etapa | null>(null);
  const [escolha, setEscolha] = useState<{ cliente: CartaoDoFunil; etapa: Etapa } | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const folha = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (escolha) folha.current?.showModal();
  }, [escolha]);
  useEffect(() => {
    if (!aviso) return;
    const relogio = setTimeout(() => setAviso(null), TEMPO_DO_AVISO);
    return () => clearTimeout(relogio);
  }, [aviso]);

  const mover = (cliente: CartaoDoFunil, etapa: Etapa, podeDesfazer = true) => {
    const antes = cliente.etapa;
    if (antes === etapa) return;
    if (!estaAtiva(etapa)) return setEscolha({ cliente, etapa });
    startTransition(async () => {
      moverNaTela({ id: cliente.id, etapa });
      const dados = new FormData();
      dados.set("etapa", etapa);
      const retorno = await mudarEtapa(cliente.id, null, dados).catch(() => ({ erro: "Sem resposta do servidor. Tente de novo." }));
      setAviso(
        retorno?.erro
          ? { texto: retorno.erro, erro: true }
          : { texto: `${cliente.nome} foi para ${ROTULO_ETAPA[etapa]}.`, desfazer: podeDesfazer ? { cliente: { ...cliente, etapa }, etapa: antes } : undefined },
      );
    });
  };
  const soltar = () => {
    setArrastado(null);
    setAlvo(null);
  };

  return (
    <>
      <search className="busca-do-funil">
        <CampoDeBusca rotulo="Buscar no funil por nome ou veículo" placeholder="Buscar por nome ou veículo" value={texto} aoMudar={setTexto} />
        {pessoas.length > 0 && (
          <Escolha
            estilo="filtro"
            rotulo="Consultor"
            buscar
            icone={<UserRound className="icone" aria-hidden />}
            opcoes={pessoas.map((p) => ({ ...p, marca: <Avatar nome={p.nome} />, total: todos.filter((c) => c.consultorId === p.id).length }))}
            valor={consultor}
            aoEscolher={setConsultor}
          />
        )}
      </search>
      <div className="etapas-do-celular" role="group" aria-label="Etapa mostrada">
        {ETAPAS.map((e) => (
          <button key={e} type="button" aria-pressed={visivel === e} onClick={() => setVisivel(e)}>
            {ROTULO_ETAPA[e]} <span className="contador">{lista.filter((c) => c.etapa === e).length}</span>
          </button>
        ))}
      </div>
      <div className="funil">
        {ETAPAS.map((etapa) => {
          const daEtapa = lista.filter((c) => c.etapa === etapa);
          return (
            <section
              key={etapa}
              className={visivel === etapa ? "coluna visivel" : "coluna"}
              aria-labelledby={`coluna-${etapa}`}
              data-alvo={alvo === etapa || undefined}
              onDragOver={(e) => {
                if (!arrastado || arrastado.etapa === etapa) return;
                e.preventDefault();
                setAlvo(etapa);
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setAlvo(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (arrastado) mover(arrastado, etapa);
                soltar();
              }}
            >
              <h2 id={`coluna-${etapa}`}>
                <span className="coluna-nome">
                  <IconeDaEtapa etapa={etapa} />
                  {ROTULO_ETAPA[etapa]}
                </span>{" "}
                <span className="contador">{daEtapa.length}</span>
              </h2>
              {daEtapa.length === 0 ? (
                <p className="suave">{arrastado ? "Solte aqui." : filtrado ? "Ninguém com esse filtro." : "Ninguém aqui."}</p>
              ) : (
                <ul>
                  {daEtapa.slice(0, MAXIMO_POR_COLUNA).map((c) => (
                    <Cartao
                      key={c.id}
                      cliente={c}
                      aoMover={() => setEscolha({ cliente: c, etapa: c.etapa })}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", c.nome);
                        setArrastado(c);
                      }}
                      onDragEnd={soltar}
                    />
                  ))}
                </ul>
              )}
              {daEtapa.length > MAXIMO_POR_COLUNA && (
                <Link className="ver-mais" href={`/clientes?etapa=${etapa}`}>
                  Ver todos
                </Link>
              )}
            </section>
          );
        })}
      </div>

      <dialog
        ref={folha}
        className="folha"
        aria-labelledby="titulo-mover"
        onClose={() => setEscolha(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {escolha && (
          <div className="folha-conteudo">
            <div className="folha-topo">
              <h2 id="titulo-mover">Mover {escolha.cliente.nome}</h2>
              <button type="button" className="botao-fechar" onClick={() => folha.current?.close()} aria-label="Fechar">
                <X className="icone" aria-hidden />
              </button>
            </div>
            <MudarEtapa
              key={`${escolha.cliente.id}${escolha.etapa}`}
              acao={mudarEtapa.bind(null, escolha.cliente.id)}
              etapaAtual={escolha.cliente.etapa}
              sugerida={escolha.etapa}
              aoConcluir={() => {
                folha.current?.close();
                setAviso({ texto: `Etapa de ${escolha.cliente.nome} atualizada.` });
              }}
            />
          </div>
        )}
      </dialog>

      <div className="aviso-curto" role="status" data-aberto={aviso ? "" : undefined}>
        {aviso && (
          <>
            <span className={aviso.erro ? "com-erro" : undefined}>{aviso.texto}</span>
            {aviso.desfazer && (
              <button
                type="button"
                onClick={() => {
                  const { cliente, etapa } = aviso.desfazer!;
                  setAviso(null);
                  mover(cliente, etapa, false);
                }}
              >
                Desfazer
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
