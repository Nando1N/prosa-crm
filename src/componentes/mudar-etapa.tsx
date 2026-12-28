"use client";

import { useState } from "react";
import { ETAPAS, type Etapa, MOTIVOS_PERDA, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import { type Acao, Campo, Formulario } from "./formulario";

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
      <Formulario acao={acao} botao="Reabrir cliente" classe="etapa-final">
        <p className="suave">
          Este cliente está em <strong>{ROTULO_ETAPA[etapaAtual]}</strong>. Reabrir volta para Conversando e apaga o motivo de perda.
        </p>
        <input type="hidden" name="etapa" value="conversando" />
      </Formulario>
    );
  }

  return (
    <Formulario acao={acao} botao={etapa === "fechado" ? "Confirmar venda" : "Mudar etapa"} aoConcluir={aoConcluir}>
      <Campo rotulo="Etapa">
        <select name="etapa" value={etapa} onChange={(e) => setEtapa(e.target.value)}>
          {ETAPAS.map((e) => (
            <option key={e} value={e}>
              {ROTULO_ETAPA[e]}
            </option>
          ))}
        </select>
      </Campo>
      {etapa === "perdido" && (
        <Campo rotulo="Motivo da perda">
          <select name="motivo_perda" value={motivo} onChange={(e) => setMotivo(e.target.value)} required>
            <option value="">Escolha</option>
            {MOTIVOS_PERDA.map((m) => (
              <option key={m} value={m}>
                {ROTULO_MOTIVO_PERDA[m]}
              </option>
            ))}
          </select>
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
