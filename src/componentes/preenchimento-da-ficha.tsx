"use client";

import { CircleCheck, Plus } from "lucide-react";
import type { CampoEssencial, preenchimento } from "@/motor/ficha";
import { editarCampo } from "./editar-ficha";

/** O que falta, e por que vale perguntar. */
const PEDIDO: Record<CampoEssencial, [nome: string, porque: string]> = {
  telefone: ["WhatsApp", "Para mandar a cotação"],
  veiculo_modelo: ["Veículo", "Qual carro, moto ou caminhão"],
  veiculo_ano: ["Ano", "Muda o valor da FIPE"],
  cidade: ["Cidade", "Onde o veículo dorme"],
  veiculo_placa: ["Placa", "Para fazer o contrato"],
  email: ["E-mail", "Para mandar os documentos"],
  origem: ["De onde veio", "Quem indicou ou onde viu"],
  proximo_contato_em: ["Próximo contato", "Quando falar de novo"],
};
const VOLTA = 2 * Math.PI * 20;

/** RN-41: quanto da ficha está pronto, e um toque para cada coisa que falta. */
export function PreenchimentoDaFicha({ feitos, total, faltam }: ReturnType<typeof preenchimento>) {
  const parte = feitos / total;
  return (
    <section className="cartao completar" aria-label="Preenchimento da ficha">
      <div className="completar-topo">
        <span className="anel" role="img" aria-label={`${feitos} de ${total} dados preenchidos`}>
          <svg viewBox="0 0 48 48" aria-hidden>
            <circle cx="24" cy="24" r="20" />
            <circle className="anel-feito" cx="24" cy="24" r="20" style={{ strokeDasharray: VOLTA, strokeDashoffset: VOLTA * (1 - parte) }} />
          </svg>
          <strong aria-hidden>{Math.round(parte * 100)}%</strong>
        </span>
        <div>
          <strong>{faltam.length ? "O que falta saber" : "Ficha completa"}</strong>
          <p className="suave">{faltam.length ? `${faltam.length === 1 ? "Falta 1 dado" : `Faltam ${faltam.length} dados`}.` : "Tudo o que ajuda a cotar está aqui."}</p>
        </div>
        {!faltam.length && <CircleCheck className="icone completo" aria-hidden />}
      </div>
      {faltam.length > 0 && (
        <div className="faltam">
          {faltam.map((campo) => (
            <button key={campo} type="button" onClick={() => editarCampo(campo)}>
              <Plus className="icone" aria-hidden />
              <span>{PEDIDO[campo][0]}</span>
              <small aria-hidden>{PEDIDO[campo][1]}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
