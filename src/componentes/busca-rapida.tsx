"use client";

import { ArrowRight, CornerDownLeft, MessageSquarePlus, Search, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { enderecoDaLista, semAcento } from "@/motor/lista-de-clientes";
import type { Etapa, Temperatura } from "@/motor/funil";
import { Avatar, EtiquetaDaEtapa } from "./base";
import { CampoDeBusca } from "./campo-de-busca";
import { useSetas } from "./usar-setas";

export type ClienteAchado = { id: string; nome: string; detalhe: string; etapa: Etapa; temperatura: Temperatura };
type Destino = { href: string; nome: string; apoio?: string; marca: ReactNode; fim?: ReactNode };

const ID = "busca-rapida";
const ESPERA = 180;

function abrirBusca() {
  const janela = document.getElementById(ID) as HTMLDialogElement | null;
  if (janela && !janela.open) janela.showModal();
}

export function BotaoDeBusca({ comAtalho = false }: { comAtalho?: boolean }) {
  return (
    <button type="button" className={comAtalho ? "abrir-busca" : "botao claro pequeno"}
      data-dica={comAtalho ? "Buscar" : undefined}
      onClick={abrirBusca} aria-haspopup="dialog" aria-label="Buscar no Prosa">
      <Search className="icone" aria-hidden />
      {comAtalho && (
        <>
          <span className="rotulo">Buscar</span>
          <kbd aria-hidden>Ctrl K</kbd>
        </>
      )}
    </button>
  );
}

/** Ctrl+K em qualquer tela: escreve o nome e abre a ficha, ou vai direto a outra tela. */
export function BuscaRapida({ telas, comNovo, buscar }: { telas: { href: string; rotulo: string }[]; comNovo: boolean; buscar: (texto: string) => Promise<ClienteAchado[]> }) {
  const id = useId();
  const rota = useRouter();
  const janela = useRef<HTMLDialogElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [texto, setTexto] = useState("");
  const [achados, setAchados] = useState<{ de: string; clientes: ClienteAchado[]; falhou?: boolean }>({ de: "", clientes: [] });
  const termo = texto.trim();
  /** Enter antes de a resposta chegar: guarda o termo e abre o primeiro assim que ela vier. */
  const abrirAoChegar = useRef("");

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      abrirBusca();
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, []);

  useEffect(() => {
    if (termo.length < 2) return;
    let vale = true;
    const relogio = setTimeout(async () => {
      const resposta = await buscar(termo).then(
        (clientes) => ({ de: termo, clientes }),
        () => ({ de: termo, clientes: [], falhou: true }),
      );
      if (!vale) return;
      setAchados(resposta);
      if (abrirAoChegar.current === termo && resposta.clientes[0]) {
        janela.current?.close();
        rota.push(`/clientes/${resposta.clientes[0].id}`);
      }
      abrirAoChegar.current = "";
    }, ESPERA);
    return () => {
      vale = false;
      clearTimeout(relogio);
    };
  }, [termo, buscar, rota]);

  const buscando = termo.length >= 2 && achados.de !== termo;
  const atalhos: Destino[] = [
    ...(comNovo
      ? [
          { href: "/conversa", nome: "Trazer conversa", marca: <MessageSquarePlus className="icone" aria-hidden /> },
          { href: "/clientes/novo", nome: "Cliente novo", marca: <UserPlus className="icone" aria-hidden /> },
        ]
      : []),
    ...telas.map((t) => ({ href: t.href, nome: t.rotulo, marca: <ArrowRight className="icone" aria-hidden /> })),
  ];
  const destinos: Destino[] =
    termo.length < 2
      ? atalhos.filter((a) => semAcento(a.nome).includes(semAcento(termo)))
      : [
          ...achados.clientes.map((c) => ({ href: `/clientes/${c.id}`, nome: c.nome, apoio: c.detalhe, marca: <Avatar nome={c.nome} />, fim: <EtiquetaDaEtapa etapa={c.etapa} /> })),
          ...atalhos.filter((a) => semAcento(a.nome).includes(semAcento(termo))),
          ...(achados.clientes.length ? [{ href: enderecoDaLista({ q: termo }), nome: `Ver todos com “${termo}”`, marca: <Search className="icone" aria-hidden /> }] : []),
        ];
  const ir = (i: number) => {
    if (!destinos[i]) return;
    janela.current?.close();
    rota.push(destinos[i].href);
  };
  const { ativo, setAtivo, aoTeclar } = useSetas(destinos.length, ir);

  return (
    <dialog
      ref={janela}
      id={ID}
      className="folha busca-rapida"
      aria-label="Buscar no Prosa"
      onClose={() => {
        abrirAoChegar.current = "";
        setTexto("");
        setAtivo(0);
      }}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="busca-rapida-conteudo" onKeyDown={(e) => {
          if (buscando && e.key === "Enter") {
            e.preventDefault();
            abrirAoChegar.current = termo;
          } else aoTeclar(e, lista.current);
        }}>
        <div className="busca-rapida-topo">
          <CampoDeBusca
            autoFocus
            rotulo="Nome, telefone, veículo ou tela"
            placeholder="Nome, telefone, veículo…"
            value={texto}
            buscando={buscando}
            aoMudar={(t) => {
              setTexto(t);
              setAtivo(0);
            }}
            role="combobox"
            aria-expanded
            aria-autocomplete="list"
            aria-controls={`${id}-lista`}
            aria-activedescendant={destinos.length ? `${id}-${ativo}` : undefined}
          />
          <button type="button" className="botao-fechar" onClick={() => janela.current?.close()} aria-label="Fechar">
            <X className="icone" aria-hidden />
          </button>
        </div>
        <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label="Resultados" aria-busy={buscando || undefined}>
          {destinos.map((d, i) => (
            <li key={d.href} id={`${id}-${i}`} role="option" aria-selected={i === ativo} data-marcada={i === ativo || undefined} onPointerMove={() => i !== ativo && setAtivo(i)} onClick={() => ir(i)}>
              {d.marca}
              <span className="escolha-nome">
                {d.nome}
                {d.apoio && <small>{d.apoio}</small>}
              </span>
              {d.fim}
              <CornerDownLeft className="icone enter" aria-hidden />
            </li>
          ))}
        </ul>
        {destinos.length === 0 && !buscando && (
          <p className="suave" role="status">
            {achados.falhou ? "Não deu para buscar agora. Tente de novo." : `Nada com “${termo}”.`}
          </p>
        )}
      </div>
    </dialog>
  );
}
