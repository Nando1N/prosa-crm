"use client";

import { Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { formatarPlaca } from "@/motor/placa";
import { BotaoEnviar } from "./base";
import { CamposDoVeiculo } from "./campos-da-ficha";
import { type Acao, Formulario, type Retorno } from "./formulario";

type Veiculo = { id: string; marca: string | null; modelo: string; ano: number | null; placa: string | null };

/** RN-41: os outros carros do mesmo cliente. */
export function OutrosVeiculos({ veiculos, acrescentar, tirar }: { veiculos: Veiculo[]; acrescentar: Acao; tirar: (veiculoId: string) => Promise<Retorno> }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [tirando, comecar] = useTransition();
  return (
    <div className="outros-veiculos">
      {veiculos.length > 0 && (
        <ul aria-label="Outros veículos">
          {veiculos.map((v) => {
            const nome = [v.marca, v.modelo, v.ano].filter(Boolean).join(" ");
            return (
              <li key={v.id}>
                <span>
                  {nome}
                  {v.placa && <span className="placa">{formatarPlaca(v.placa)}</span>}
                </span>
                <button
                  type="button"
                  className="botao-de-linha"
                  disabled={tirando}
                  aria-label={`Tirar ${nome}`}
                  onClick={() => comecar(async () => setErro((await tirar(v.id).catch(() => ({ erro: "Sem resposta do servidor." })))?.erro ?? ""))}
                >
                  <X className="icone" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {erro && (
        <p className="com-erro" role="alert">
          {erro}
        </p>
      )}
      {aberto ? (
        <Formulario
          acao={acrescentar}
          aoConcluir={() => setAberto(false)}
          rodape={(enviando) => (
            <div className="acoes">
              <BotaoEnviar enviando={enviando}>Acrescentar</BotaoEnviar>
              <button type="button" className="botao claro" onClick={() => setAberto(false)}>
                Cancelar
              </button>
            </div>
          )}
        >
          <div className="grade-campos">
            <CamposDoVeiculo completo={false} />
          </div>
        </Formulario>
      ) : (
        <button type="button" className="preencher" onClick={() => setAberto(true)}>
          <Plus className="icone" aria-hidden />
          Outro veículo
        </button>
      )}
    </div>
  );
}
