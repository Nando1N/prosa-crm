"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { contarDias } from "@/motor/datas";
import { DIAS_PARADOS, type FiltrosDaLista } from "@/motor/lista-de-clientes";
import { Escolha, type Opcao } from "./escolha";
import { Campo } from "./formulario";

export type FiltrosDaGaveta = Pick<FiltrosDaLista, "cidade" | "modelo" | "desde" | "ate" | "parados">;
const VAZIOS: FiltrosDaGaveta = { cidade: "", modelo: "", desde: "", ate: "", parados: 0 };

const paraOpcoes = (contagem: Record<string, number>, todas: string): Opcao[] => [
  { id: "", nome: todas },
  ...Object.entries(contagem)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "pt-BR"))
    .map(([id, total]) => ({ id, nome: id, total })),
];

/** Os filtros de menos uso, numa gaveta. Só valem ao aplicar, para não recarregar a lista a cada campo. */
export function MaisFiltros({
  filtros,
  ligados,
  cidades,
  modelos,
  aoAplicar,
}: {
  filtros: FiltrosDaLista;
  /** Quantos destes filtros estão valendo. */
  ligados: number;
  cidades: Record<string, number>;
  modelos: Record<string, number>;
  aoAplicar: (escolha: FiltrosDaGaveta) => void;
}) {
  const id = useId();
  const gaveta = useRef<HTMLDialogElement>(null);
  const [escolha, setEscolha] = useState<FiltrosDaGaveta>(VAZIOS);
  const mudar = (parte: Partial<FiltrosDaGaveta>) => setEscolha((e) => ({ ...e, ...parte }));
  const invertido = escolha.desde !== "" && escolha.ate !== "" && escolha.desde > escolha.ate;

  const abrir = () => {
    const { cidade, modelo, desde, ate, parados } = filtros;
    setEscolha({ cidade, modelo, desde, ate, parados });
    gaveta.current?.showModal();
  };
  const aplicar = (nova: FiltrosDaGaveta) => {
    gaveta.current?.close();
    aoAplicar(nova);
  };

  return (
    <>
      <button type="button" className="mais-filtros" onClick={abrir} aria-haspopup="dialog" data-ligado={ligados > 0 || undefined}>
        <SlidersHorizontal className="icone" aria-hidden />
        Mais filtros
        {ligados > 0 && (
          <span className="mais-filtros-total">
            {ligados} <span className="so-leitor">{ligados === 1 ? "ligado" : "ligados"}</span>
          </span>
        )}
      </button>
      <dialog ref={gaveta} className="folha gaveta" aria-labelledby={id} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <form
          className="folha-conteudo"
          onSubmit={(e) => {
            e.preventDefault();
            if (!invertido) aplicar(escolha);
          }}
        >
          <div className="folha-topo">
            <h2 id={id}>Mais filtros</h2>
            <button type="button" className="botao-fechar" onClick={() => gaveta.current?.close()} aria-label="Fechar">
              <X className="icone" aria-hidden />
            </button>
          </div>
          <Campo rotulo="Cidade">
            <Escolha rotulo="Cidade" buscar livre opcoes={paraOpcoes(cidades, "Todas")} valor={escolha.cidade} aoEscolher={(cidade) => mudar({ cidade })} />
          </Campo>
          <Campo rotulo="Modelo do carro">
            <Escolha rotulo="Modelo do carro" buscar livre opcoes={paraOpcoes(modelos, "Todos")} valor={escolha.modelo} aoEscolher={(modelo) => mudar({ modelo })} />
          </Campo>
          <Campo rotulo="Tempo sem conversa">
            <Escolha
              rotulo="Tempo sem conversa"
              opcoes={[{ id: "", nome: "Qualquer" }, ...DIAS_PARADOS.map((d) => ({ id: String(d), nome: `${contarDias(d)} ou mais` }))]}
              valor={escolha.parados ? String(escolha.parados) : ""}
              aoEscolher={(d) => mudar({ parados: Number(d) })}
            />
          </Campo>
          <div className="gaveta-datas">
            <Campo rotulo="Cadastro a partir de">
              <input type="date" value={escolha.desde} onChange={(e) => mudar({ desde: e.target.value })} />
            </Campo>
            <Campo rotulo="Cadastro até">
              <input type="date" value={escolha.ate} onChange={(e) => mudar({ ate: e.target.value })} aria-invalid={invertido || undefined} aria-describedby={invertido ? `${id}-erro` : undefined} />
            </Campo>
          </div>
          {invertido && (
            <p className="recado erro" role="alert" id={`${id}-erro`}>
              O fim vem antes do começo. Troque uma das datas.
            </p>
          )}
          <div className="gaveta-acoes">
            <button type="button" className="botao claro" onClick={() => aplicar(VAZIOS)}>
              Limpar
            </button>
            <button type="submit" className="botao">
              Ver clientes
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
