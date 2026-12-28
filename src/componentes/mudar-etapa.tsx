"use client";

import { useState } from "react";
import { type Etapa, MOTIVOS_PERDA, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import { Escolha } from "./escolha";
import { type Acao, Campo, Formulario } from "./formulario";
import { OPCOES_DE_ETAPA } from "./icones-do-funil";

/** Muda a etapa. Perdido pede o motivo (RN-06); fechado ou perdido mostra o Reabrir (RN-07). */
export function MudarEtapa({
  acao,
  etapaAtual,
  sugerida = etapaAtual,
  aoConcluir,
}: {
  acao: Acao;
  etapaAtual: Etapa;
  /** A etapa que já vem escolhida, quando o cartão foi solto numa coluna do funil. */
  sugerida?: Etapa;
  aoConcluir?: () => void;
}) {
  const final = etapaAtual === "fechado" || etapaAtual === "perdido";
  const [etapa, setEtapa] = useState<string>(final ? "conversando" : sugerida);
  const [motivo, setMotivo] = useState("");

  if (final) {
    return (
      <Formulario acao={acao} botao="Reabrir cliente" classe="etapa-final" aoConcluir={aoConcluir}>
        <p className="suave">
          Este cliente está em <strong>{ROTULO_ETAPA[etapaAtual]}</strong>. Reabrir volta para Conversando e apaga o motivo de perda.
        </p>
        <input type="hidden" name="etapa" value="conversando" />
      </Formulario>
    );
  }

  return (
    <Formulario acao={acao} botao={etapa === "fechado" ? "Confirmar venda" : "Mudar etapa"} aoConcluir={aoConcluir}>
      <Campo rotulo="Nova etapa">
        <Escolha rotulo="Nova etapa" name="etapa" opcoes={OPCOES_DE_ETAPA} valor={etapa} aoEscolher={setEtapa} />
      </Campo>
      {etapa === "perdido" && (
        <Campo rotulo="Motivo da perda">
          <Escolha rotulo="Motivo da perda" name="motivo_perda" required opcoes={MOTIVOS_PERDA.map((id) => ({ id, nome: ROTULO_MOTIVO_PERDA[id] }))} valor={motivo} aoEscolher={setMotivo} />
        </Campo>
      )}
      {etapa === "perdido" && motivo === "outro" && (
        <Campo rotulo="Qual?">
          <input name="motivo_perda_texto" maxLength={200} required />
        </Campo>
      )}
    </Formulario>
  );
}
