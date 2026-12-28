"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { TAMANHO_DO_TITULO } from "@/motor/chat";
import { BotaoEnviar } from "./base";
import { BotaoDeAcao } from "./botao-de-acao";
import { Formulario, type Retorno } from "./formulario";

/** RN-42: o nome da conversa aberta, com mudar e apagar. */
export function TituloDoChat({
  titulo,
  renomear,
  apagar,
}: {
  titulo: string;
  renomear: (anterior: Retorno, dados: FormData) => Promise<Retorno>;
  apagar: () => Promise<Retorno>;
}) {
  const [mudando, setMudando] = useState(false);
  if (mudando) {
    return (
      <div className="titulo-do-chat" data-mudando>
        <Formulario
          acao={renomear}
          aoConcluir={() => setMudando(false)}
          rodape={(enviando) => (
            <div className="acoes">
              <BotaoEnviar enviando={enviando}>Salvar</BotaoEnviar>
              <button type="button" className="botao claro" onClick={() => setMudando(false)} disabled={enviando}>
                Cancelar
              </button>
            </div>
          )}
        >
          <label className="so-leitor" htmlFor="nome-da-conversa">
            Nome da conversa
          </label>
          <input id="nome-da-conversa" name="titulo" defaultValue={titulo} required maxLength={TAMANHO_DO_TITULO} autoComplete="off" autoFocus />
        </Formulario>
      </div>
    );
  }
  return (
    <div className="titulo-do-chat">
      <h2 title={titulo}>{titulo}</h2>
      <button type="button" className="botao-de-linha" onClick={() => setMudando(true)} aria-label="Mudar o nome da conversa" title="Mudar o nome">
        <Pencil className="icone" aria-hidden />
      </button>
      <BotaoDeAcao acao={apagar} rotulo="Apagar" classe="perigo" confirmar="Apagar esta conversa? Ela sai da sua lista; as perguntas continuam no registro que o gestor vê." />
    </div>
  );
}
