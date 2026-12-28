"use client";

import { Check, Pencil, Plus } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { CampoDaFicha, GrupoDaFicha } from "@/motor/ficha";
import { BotaoEnviar } from "./base";
import { CAMPOS_DO_GRUPO, type ValoresDaFicha } from "./campos-da-ficha";
import { grupoDoCampo, useAoEditar } from "./editar-ficha";
import { type Acao, Formulario } from "./formulario";

export type LinhaDaFicha = { campo: CampoDaFicha; rotulo: string; valor: ReactNode; larga?: boolean };

/**
 * RN-41: uma parte da ficha. Lê-se como lista; o lápis troca a lista pelos campos, no mesmo
 * lugar, e cada parte se salva sozinha. O que está vazio é um convite para preencher.
 */
export function ParteDaFicha({
  grupo,
  titulo,
  icone,
  linhas,
  valores,
  acao,
  children,
}: {
  grupo: GrupoDaFicha;
  titulo: string;
  icone: ReactNode;
  linhas: LinhaDaFicha[];
  valores: ValoresDaFicha;
  acao: Acao;
  children?: ReactNode;
}) {
  const id = useId();
  const caixa = useRef<HTMLElement>(null);
  const lapis = useRef<HTMLButtonElement>(null);
  const [editando, setEditando] = useState<CampoDaFicha | null>(null);
  const [salvo, setSalvo] = useState(false);
  const Campos = CAMPOS_DO_GRUPO[grupo];

  useAoEditar((campo) => grupoDoCampo(campo) === grupo && setEditando(campo));

  useEffect(() => {
    if (!editando) return;
    caixa.current?.scrollIntoView({ block: "nearest" });
    const campo = caixa.current?.querySelector("form")?.elements.namedItem(editando);
    if (campo instanceof HTMLElement) campo.focus();
  }, [editando]);
  useEffect(() => {
    if (!salvo) return;
    const relogio = setTimeout(() => setSalvo(false), 2500);
    return () => clearTimeout(relogio);
  }, [salvo]);

  const fechar = () => {
    setEditando(null);
    requestAnimationFrame(() => lapis.current?.focus({ preventScroll: true }));
  };

  return (
    <section ref={caixa} className="cartao parte-da-ficha" aria-labelledby={id} data-editando={editando ? "" : undefined}>
      <header>
        {icone}
        <h2 id={id}>{titulo}</h2>
        <span className="salvo" role="status">
          {salvo && (
            <>
              <Check className="icone" aria-hidden /> Salvo
            </>
          )}
        </span>
        {!editando && (
          <button ref={lapis} type="button" className="botao-de-linha" onClick={() => setEditando(linhas[0]!.campo)} aria-label={`Editar ${titulo.toLowerCase()}`}>
            <Pencil className="icone" aria-hidden />
          </button>
        )}
      </header>
      {editando ? (
        <div onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector(":popover-open") && fechar()}>
          <Formulario
            acao={acao}
            avisarAoSair
            aoConcluir={() => {
              setSalvo(true);
              fechar();
            }}
            rodape={(enviando) => (
              <div className="acoes">
                <BotaoEnviar enviando={enviando}>Salvar</BotaoEnviar>
                <button type="button" className="botao claro" onClick={fechar} disabled={enviando}>
                  Cancelar
                </button>
              </div>
            )}
          >
            <div className="grade-campos">
              <Campos valores={valores} />
            </div>
          </Formulario>
        </div>
      ) : (
        <dl>
          {linhas.map(({ campo, rotulo, valor, larga }) => (
            <div key={campo} className={larga ? "larga" : undefined}>
              <dt>{rotulo}</dt>
              <dd>
                {valor || (
                  <button type="button" className="preencher" onClick={() => setEditando(campo)} aria-label={`Preencher ${rotulo.toLowerCase()}`}>
                    <Plus className="icone" aria-hidden />
                    Preencher
                  </button>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}
