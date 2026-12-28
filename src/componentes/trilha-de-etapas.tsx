"use client";

import { X } from "lucide-react";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { ETAPAS, type Etapa, estaAtiva, ROTULO_ETAPA } from "@/motor/funil";
import type { Acao } from "./formulario";
import { IconeDaEtapa } from "./icones-do-funil";
import { MudarEtapa } from "./mudar-etapa";

/**
 * RN-05 a RN-07: a etapa do cliente como trilha. Tocar numa etapa ativa muda na hora;
 * fechar, perder e reabrir passam pela confirmação.
 */
export function TrilhaDeEtapas({ etapa: gravada, acao }: { etapa: Etapa; acao: Acao }) {
  const [etapa, mudarNaTela] = useOptimistic(gravada);
  const [pedida, setPedida] = useState<Etapa | null>(null);
  const [recado, setRecado] = useState<{ texto: string; erro?: boolean } | null>(null);
  const folha = useRef<HTMLDialogElement>(null);
  const ativa = estaAtiva(etapa);
  const ordem = ETAPAS.indexOf(etapa);

  useEffect(() => {
    if (pedida) folha.current?.showModal();
  }, [pedida]);

  const tocar = (nova: Etapa) => {
    if (nova === etapa) return;
    if (!ativa || !estaAtiva(nova)) return setPedida(nova);
    startTransition(async () => {
      mudarNaTela(nova);
      const dados = new FormData();
      dados.set("etapa", nova);
      const r = await acao(null, dados).catch(() => ({ erro: "Sem resposta do servidor. Tente de novo." }));
      setRecado(r?.erro ? { texto: r.erro, erro: true } : { texto: `Agora em ${ROTULO_ETAPA[nova]}.` });
    });
  };

  return (
    <div className="trilha">
      <ol aria-label="Etapa do cliente">
        {ETAPAS.map((e, i) => (
          <li key={e} data-etapa={e} data-passou={(etapa !== "perdido" && i < ordem) || undefined}>
            <button type="button" aria-current={e === etapa ? "step" : undefined} onClick={() => tocar(e)}>
              <IconeDaEtapa etapa={e} />
              <span>{ROTULO_ETAPA[e]}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="trilha-atual" aria-hidden>
        Etapa: <strong>{ROTULO_ETAPA[etapa]}</strong>
      </p>
      <p className={recado?.erro ? "trilha-recado com-erro" : "trilha-recado"} role="status">
        {recado?.texto}
      </p>
      <dialog ref={folha} className="folha" aria-labelledby="titulo-etapa" onClose={() => setPedida(null)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {pedida && (
          <div className="folha-conteudo">
            <div className="folha-topo">
              <h2 id="titulo-etapa">{ativa ? `Mudar para ${ROTULO_ETAPA[pedida]}` : "Reabrir cliente"}</h2>
              <button type="button" className="botao-fechar" onClick={() => folha.current?.close()} aria-label="Fechar">
                <X className="icone" aria-hidden />
              </button>
            </div>
            <MudarEtapa
              acao={acao}
              etapaAtual={etapa}
              sugerida={pedida}
              aoConcluir={() => {
                folha.current?.close();
                setRecado({ texto: "Etapa atualizada." });
              }}
            />
          </div>
        )}
      </dialog>
    </div>
  );
}
