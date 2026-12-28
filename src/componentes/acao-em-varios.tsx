"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { marcarRetornoDeVarios, mudarEtapaDeVarios, transferirVarios } from "@/app/(sistema)/clientes/lote-acoes";
import { type Etapa, MOTIVOS_PERDA, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import { Avatar } from "./base";
import { Escolha } from "./escolha";
import { Campo, Formulario } from "./formulario";
import { OPCOES_DE_ETAPA } from "./icones-do-funil";

export type TipoDeAcao = "etapa" | "retorno" | "consultor";
const TELA = {
  etapa: { titulo: "Mudar etapa", acao: mudarEtapaDeVarios },
  retorno: { titulo: "Marcar retorno", acao: marcarRetornoDeVarios },
  consultor: { titulo: "Passar para outro consultor", acao: transferirVarios },
};

/** A janela que muda um ou vários clientes de uma vez. Diz para quem vale antes de confirmar. */
export function AcaoEmVarios({
  tipo,
  clientes,
  consultores,
  hoje,
  aoFechar,
  aoConcluir,
}: {
  tipo: TipoDeAcao;
  clientes: { id: string; nome: string; etapa: Etapa }[];
  consultores: { id: string; nome: string }[];
  hoje: string;
  aoFechar: () => void;
  aoConcluir: (recado: string) => void;
}) {
  const id = useId();
  const janela = useRef<HTMLDialogElement>(null);
  const [etapa, setEtapa] = useState<string>(clientes.length === 1 ? clientes[0]!.etapa : "");
  const [motivo, setMotivo] = useState("");
  const [para, setPara] = useState("");
  const { titulo, acao } = TELA[tipo];
  const quantos = clientes.length === 1 ? clientes[0]!.nome : `${clientes.length} clientes marcados`;

  useEffect(() => janela.current?.showModal(), []);

  return (
    <dialog ref={janela} className="folha" aria-labelledby={id} onClose={aoFechar} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="folha-conteudo">
        <div className="folha-topo">
          <div>
            <h2 id={id}>{titulo}</h2>
            <p className="suave">{quantos}</p>
          </div>
          <button type="button" className="botao-fechar" onClick={() => janela.current?.close()} aria-label="Fechar">
            <X className="icone" aria-hidden />
          </button>
        </div>
        <Formulario acao={acao} botao={tipo === "etapa" && etapa === "fechado" ? "Confirmar venda" : titulo} aoConcluir={aoConcluir}>
          {clientes.map((c) => (
            <input key={c.id} type="hidden" name="id" value={c.id} />
          ))}
          {tipo === "etapa" && (
            <>
              <Campo rotulo="Nova etapa">
                <Escolha rotulo="Nova etapa" name="etapa" required opcoes={OPCOES_DE_ETAPA} valor={etapa} aoEscolher={setEtapa} />
              </Campo>
              {etapa === "perdido" && (
                <Campo rotulo="Motivo da perda">
                  <Escolha rotulo="Motivo da perda" name="motivo_perda" required opcoes={MOTIVOS_PERDA.map((m) => ({ id: m, nome: ROTULO_MOTIVO_PERDA[m] }))} valor={motivo} aoEscolher={setMotivo} />
                </Campo>
              )}
              {etapa === "perdido" && motivo === "outro" && (
                <Campo rotulo="Qual?">
                  <input name="motivo_perda_texto" maxLength={200} required />
                </Campo>
              )}
              {(etapa === "fechado" || etapa === "perdido") && <p className="suave">O próximo passo e a data de retorno são apagados. Para voltar atrás, reabra pela ficha.</p>}
            </>
          )}
          {tipo === "retorno" && (
            <Campo rotulo="Dia do retorno">
              <input type="date" name="dia" min={hoje} defaultValue={hoje} required />
            </Campo>
          )}
          {tipo === "consultor" && (
            <Campo rotulo="Consultor">
              <Escolha rotulo="Consultor" name="consultor_id" buscar required opcoes={consultores.map((p) => ({ ...p, marca: <Avatar nome={p.nome} /> }))} valor={para} aoEscolher={setPara} />
            </Campo>
          )}
        </Formulario>
      </div>
    </dialog>
  );
}
