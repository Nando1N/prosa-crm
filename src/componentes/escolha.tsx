"use client";

import { Check, ChevronDown, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { semAcento } from "@/motor/lista-de-clientes";
import { CampoDeBusca } from "./campo-de-busca";
import { useSetas } from "./usar-setas";

export type Opcao = { id: string; nome: string; apoio?: string; total?: number; marca?: ReactNode };

/** A partir daqui a lista ganha busca sozinha. Lista de pessoas sempre tem (`buscar`). */
const MUITAS = 7;
const CELULAR = "(max-width: 639px)";
const FOLGA = 6;

type Props = {
  /** O que se escolhe. Dá nome ao botão para o leitor de tela. */
  rotulo: string;
  opcoes: Opcao[];
  valor?: string;
  valorInicial?: string;
  aoEscolher?: (id: string) => void;
  /** Com nome, o valor vai junto no formulário. */
  name?: string;
  required?: boolean;
  vazio?: string;
  buscar?: boolean;
  /** Aceita o que a pessoa escrever, mesmo fora da lista. */
  livre?: boolean;
  /** `filtro` é o botão compacto: mostra o rótulo até haver uma escolha, e aí ganha o X. */
  estilo?: "campo" | "filtro";
  icone?: ReactNode;
};

/**
 * A lista de escolha do Prosa: abre ao lado do botão no computador e como folha no celular.
 * Fica na camada de cima do navegador (popover), então nenhuma caixa a corta.
 */
export function Escolha({ rotulo, opcoes, valor, valorInicial = "", aoEscolher, name, required, vazio = "Escolha", buscar, livre, estilo = "campo", icone }: Props) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const guardado = useRef<HTMLInputElement>(null);
  const [interno, setInterno] = useState(valorInicial);
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const [lugar, setLugar] = useState<CSSProperties>({});

  const atual = valor ?? interno;
  const comBusca = buscar || livre || opcoes.length > MUITAS;
  const procurado = semAcento(termo.trim());
  const achadas = procurado ? opcoes.filter((o) => semAcento(`${o.nome} ${o.apoio ?? ""}`).includes(procurado)) : opcoes;
  const visiveis = livre && procurado && !achadas.some((o) => semAcento(o.nome) === procurado) ? [...achadas, { id: termo.trim(), nome: `Usar “${termo.trim()}”` }] : achadas;
  const escolhida = opcoes.find((o) => o.id === atual) ?? (livre && atual ? { id: atual, nome: atual } : undefined);
  const filtrando = estilo === "filtro" && atual !== "";

  const escolher = (novo: string) => {
    caixa.current?.hidePopover();
    if (novo === atual) return;
    setInterno(novo);
    aoEscolher?.(novo);
    // O formulário fica sabendo que mudou e tira a marca de erro.
    guardado.current?.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const { ativo, setAtivo, aoTeclar } = useSetas(visiveis.length, (i) => escolher(visiveis[i]!.id));

  const posicionar = () => {
    const b = botao.current?.getBoundingClientRect();
    if (!b) return;
    if (matchMedia(CELULAR).matches) {
      // O teclado do celular cobre o fim da tela: a folha sobe com ele.
      const v = visualViewport;
      setLugar(v ? { bottom: Math.max(0, innerHeight - v.height - v.offsetTop), maxHeight: v.height * 0.75 } : {});
      return;
    }
    const largura = Math.min(Math.max(b.width, 232), innerWidth - 2 * FOLGA);
    const embaixo = innerHeight - b.bottom - 2 * FOLGA;
    const emCima = b.top - 2 * FOLGA;
    const abreParaCima = embaixo < 260 && emCima > embaixo;
    setLugar({
      width: largura,
      left: Math.max(FOLGA, Math.min(b.left, innerWidth - largura - FOLGA)),
      maxHeight: Math.min(360, abreParaCima ? emCima : embaixo),
      ...(abreParaCima ? { bottom: innerHeight - b.top + FOLGA } : { top: b.bottom + FOLGA }),
    });
  };

  useEffect(() => {
    if (!aberto) return;
    const seguir = () => posicionar();
    addEventListener("scroll", seguir, { capture: true, passive: true });
    addEventListener("resize", seguir);
    visualViewport?.addEventListener("resize", seguir);
    return () => {
      removeEventListener("scroll", seguir, { capture: true });
      removeEventListener("resize", seguir);
      visualViewport?.removeEventListener("resize", seguir);
    };
  }, [aberto]);

  // No celular a folha é a única coisa que rola: a página de trás fica parada,
  // senão o dedo arrasta a tela e o toque na opção se perde.
  useEffect(() => {
    if (!aberto || !matchMedia(CELULAR).matches) return;
    const raiz = document.documentElement;
    const antes = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    const folha = caixa.current;
    const segurar = (e: TouchEvent) => {
      const l = lista.current;
      const rola = !!l && l.scrollHeight > l.clientHeight && e.target instanceof Node && l.contains(e.target);
      if (!rola && e.cancelable) e.preventDefault();
    };
    folha?.addEventListener("touchmove", segurar, { passive: false });
    return () => {
      raiz.style.overflow = antes;
      folha?.removeEventListener("touchmove", segurar);
    };
  }, [aberto]);

  const abrir = () => {
    posicionar();
    setTermo("");
    setAtivo(Math.max(0, opcoes.findIndex((o) => o.id === atual)));
    caixa.current?.showPopover();
    // No celular, o teclado só sobe se a pessoa tocar na busca.
    const busca = matchMedia(CELULAR).matches ? null : caixa.current?.querySelector("input");
    (busca ?? lista.current)?.focus();
    lista.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  };

  const naLista = { "aria-controls": `${id}-lista`, "aria-activedescendant": visiveis.length ? `${id}-${ativo}` : undefined };
  return (
    <span className={`escolha ${estilo}`} data-ativo={filtrando || undefined}>
      {name && (
        <input ref={guardado} className="escolha-valor" name={name} value={atual} required={required} onChange={() => {}} onFocus={() => botao.current?.focus()} tabIndex={-1} aria-hidden autoComplete="off" />
      )}
      <button
        ref={botao}
        type="button"
        className="escolha-botao"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label={`${rotulo}: ${escolhida?.nome ?? vazio}`}
        // Já aberta, o toque no botão fecha: o navegador fecha no pressionar, e o clique não reabre.
        onPointerDown={(e) => (e.currentTarget.dataset.estava = String(aberto))}
        onClick={(e) => {
          e.preventDefault();
          const estava = e.currentTarget.dataset.estava === "true";
          delete e.currentTarget.dataset.estava;
          if (!estava) abrir();
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          abrir();
        }}
      >
        {escolhida?.marca ?? icone}
        <span className={escolhida ? "escolha-nome" : "escolha-nome suave"}>{estilo === "filtro" && !filtrando ? rotulo : (escolhida?.nome ?? vazio)}</span>
        {!filtrando && <ChevronDown className="icone escolha-seta" aria-hidden />}
      </button>
      {filtrando && (
        <button type="button" className="escolha-limpar" onClick={() => escolher("")} aria-label={`Tirar o filtro ${escolhida?.nome ?? rotulo}`}>
          <X className="icone" aria-hidden />
        </button>
      )}
      <div
        ref={caixa}
        popover="auto"
        className="escolha-caixa"
        style={lugar}
        onToggle={(e) => setAberto(e.newState === "open")}
        // Dentro de um <label>, o toque na lista não pode voltar para o campo.
        onClick={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Tab") caixa.current?.hidePopover();
          else aoTeclar(e, lista.current);
        }}
      >
        <strong className="escolha-titulo">{rotulo}</strong>
        {comBusca && (
          <CampoDeBusca
            rotulo={`Procurar em ${rotulo}`}
            placeholder={buscar ? "Digite o nome" : "Procurar"}
            value={termo}
            aoMudar={(t) => {
              setTermo(t);
              setAtivo(0);
            }}
            role="combobox"
            aria-expanded
            aria-autocomplete="list"
            {...naLista}
          />
        )}
        <ul ref={lista} id={`${id}-lista`} role="listbox" aria-label={rotulo} tabIndex={comBusca ? -1 : 0} {...(comBusca ? {} : { "aria-activedescendant": naLista["aria-activedescendant"] })}>
          {visiveis.map((o, i) => (
            <li key={o.id} id={`${id}-${i}`} role="option" aria-selected={o.id === atual} data-marcada={i === ativo || undefined} onPointerMove={() => i !== ativo && setAtivo(i)} onClick={() => escolher(o.id)}>
              {o.marca}
              <span className="escolha-nome">
                {o.nome}
                {o.apoio && <small>{o.apoio}</small>}
              </span>
              {o.total !== undefined && <span className="contador">{o.total}</span>}
              {o.id === atual && <Check className="icone" aria-hidden />}
            </li>
          ))}
        </ul>
        {visiveis.length === 0 && (
          <p className="suave" role="status">
            Ninguém com “{termo.trim()}”.
          </p>
        )}
      </div>
    </span>
  );
}
