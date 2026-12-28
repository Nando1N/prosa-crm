"use client";

import { CalendarClock, Pencil } from "lucide-react";
import { startTransition, useActionState, useRef, useState } from "react";
import type { CampoDaFicha } from "@/motor/ficha";
import { type Dia, somarDias } from "@/motor/datas";
import { dizerRetorno } from "@/motor/lista-de-clientes";
import { BotaoEnviar } from "./base";
import { CamposDoRetorno } from "./campos-da-ficha";
import { grupoDoCampo, useAoEditar } from "./editar-ficha";
import { type Acao, Formulario } from "./formulario";

const POR_EXTENSO = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const ATALHOS = [
  { nome: "Hoje", dias: 0 },
  { nome: "Amanhã", dias: 1 },
  { nome: "Em 3 dias", dias: 3 },
  { nome: "Em 1 semana", dias: 7 },
];

/** RN-09: o combinado com o cliente. Um toque marca ou adia; o lápis abre o passo, o dia e a hora. */
export function ProximoContato({ passo, dia, hora, hoje, acao }: { passo: string | null; dia: Dia | null; hora: string | null; hoje: Dia; acao: Acao }) {
  const [editando, setEditando] = useState<CampoDaFicha | null>(null);
  const [retorno, agir, agindo] = useActionState(acao, null);
  const caixa = useRef<HTMLElement>(null);
  const abrir = (campo: CampoDaFicha) => {
    setEditando(campo);
    requestAnimationFrame(() => {
      const el = caixa.current?.querySelector("form")?.elements.namedItem(campo);
      if (el instanceof HTMLElement) el.focus();
    });
  };
  useAoEditar((campo) => grupoDoCampo(campo) === "retorno" && abrir(campo));

  const marcar = (dias: number) => {
    const dados = new FormData();
    dados.set("proximo_passo", passo ?? "");
    dados.set("proximo_contato_em", somarDias(hoje, dias));
    dados.set("proximo_contato_hora", hora?.slice(0, 5) ?? "");
    startTransition(() => agir(dados));
  };
  const relativo = dia ? dizerRetorno(dia, hoje) : null;

  return (
    <section ref={caixa} className="cartao proximo-contato" aria-labelledby="titulo-retorno" data-atrasado={(dia && dia < hoje) || undefined}>
      <header>
        <CalendarClock className="icone" aria-hidden />
        <h2 id="titulo-retorno">Próximo contato</h2>
        {!editando && (
          <button type="button" className="botao-de-linha" onClick={() => abrir("proximo_passo")} aria-label="Editar próximo contato">
            <Pencil className="icone" aria-hidden />
          </button>
        )}
      </header>
      {editando ? (
        <Formulario
          acao={acao}
          avisarAoSair
          aoConcluir={() => setEditando(null)}
          rodape={(enviando) => (
            <div className="acoes">
              <BotaoEnviar enviando={enviando}>Salvar</BotaoEnviar>
              <button type="button" className="botao claro" onClick={() => setEditando(null)} disabled={enviando}>
                Cancelar
              </button>
            </div>
          )}
        >
          <div className="grade-campos">
            <CamposDoRetorno valores={{ proximo_passo: passo, proximo_contato_em: dia, proximo_contato_hora: hora }} />
          </div>
        </Formulario>
      ) : (
        <>
          {dia ? (
            <p className="retorno-dia">
              <strong>
                {POR_EXTENSO.format(new Date(`${dia}T00:00:00Z`))}
                {hora && `, às ${hora.slice(0, 5)}`}
              </strong>
              <span className={`retorno ${relativo!.tom}`}>{relativo!.texto}</span>
            </p>
          ) : (
            <p className="suave">Nada combinado. Marque um dia para ele aparecer na tela Hoje.</p>
          )}
          {passo && <p>{passo}</p>}
          <div className="atalhos-de-dia" role="group" aria-label={dia ? "Mudar o dia" : "Marcar para"} aria-busy={agindo || undefined}>
            {ATALHOS.filter((a) => somarDias(hoje, a.dias) !== dia).map((a) => (
              <button key={a.dias} type="button" disabled={agindo} onClick={() => marcar(a.dias)}>
                {a.nome}
              </button>
            ))}
          </div>
          {retorno?.erro && (
            <p className="com-erro" role="alert">
              {retorno.erro}
            </p>
          )}
        </>
      )}
    </section>
  );
}
