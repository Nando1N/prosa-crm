"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { listarAutores, separarMensagens } from "@/motor/whatsapp";
import { type Acao, Campo, Formulario } from "./formulario";

const TAMANHO_MAXIMO_ARQUIVO = 2_000_000;

/** Acha o autor que parece ser o consultor: o mesmo primeiro nome, sem acento. */
function adivinharConsultor(autores: string[], nomeDoConsultor: string): string {
  const primeiro = (t: string) =>
    t
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .split(/\s+/)[0] ?? "";
  const alvo = primeiro(nomeDoConsultor);
  return autores.find((a) => primeiro(a) === alvo) ?? "";
}

function CamposDaConversa({ nomeDoConsultor, exemplo }: { nomeDoConsultor: string; exemplo: string }) {
  const [texto, setTexto] = useState("");
  const [origem, setOrigem] = useState<"colada" | "arquivo">("colada");
  const [consultor, setConsultor] = useState("");
  const [avisoArquivo, setAvisoArquivo] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const idDica = useId();

  const { autores, quantas } = useMemo(() => {
    const { mensagens } = separarMensagens(texto);
    return { autores: listarAutores(mensagens), quantas: mensagens.length };
  }, [texto]);

  // Escolhe sozinho quem é o consultor quando o nome bate; a pessoa pode trocar.
  const escolhido = autores.includes(consultor) ? consultor : adivinharConsultor(autores, nomeDoConsultor);

  useEffect(() => {
    const form = area.current?.form;
    if (!form) return;
    const limpar = () => {
      setTexto("");
      setOrigem("colada");
      setConsultor("");
      setAvisoArquivo("");
    };
    form.addEventListener("reset", limpar);
    return () => form.removeEventListener("reset", limpar);
  }, []);

  function preencher(novo: string, deOnde: "colada" | "arquivo") {
    if (area.current) area.current.value = novo;
    setTexto(novo);
    setOrigem(deOnde);
  }

  return (
    <>
      <Campo
        rotulo="Conversa do WhatsApp"
        dica={
          <span id={idDica}>
            No WhatsApp: abra a conversa, toque em ⋮ ou no nome, <strong>Exportar conversa</strong> (sem mídia), e escolha o arquivo abaixo. Ou
            copie e cole as mensagens aqui.
          </span>
        }
      >
        <textarea
          ref={area}
          name="conversa"
          rows={7}
          maxLength={30000}
          aria-describedby={idDica}
          placeholder={"26/12/2026 14:02 - Marcos: Boa tarde! Quanto fica pra um Onix 2019?\n26/12/2026 14:05 - Você: Boa tarde, Marcos! ..."}
          onInput={(e) => {
            setTexto(e.currentTarget.value);
            setOrigem("colada");
          }}
        />
      </Campo>
      <input type="hidden" name="origem" value={origem} />

      <div className="linha-de-botoes">
        <label className="botao claro arquivo">
          Escolher arquivo .txt
          <input
            type="file"
            accept=".txt,text/plain"
            className="escondido"
            onChange={async (e) => {
              const arquivo = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!arquivo) return;
              if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
                setAvisoArquivo("Arquivo grande demais. Exporte sem mídia ou cole só a parte mais recente.");
                return;
              }
              setAvisoArquivo(`Arquivo carregado: ${arquivo.name}`);
              preencher(await arquivo.text(), "arquivo");
            }}
          />
        </label>
        <button type="button" className="botao claro" onClick={() => preencher(exemplo, "colada")}>
          Usar uma conversa de exemplo
        </button>
      </div>
      {avisoArquivo && (
        <p className="suave" role="status">
          {avisoArquivo}
        </p>
      )}

      {texto.trim() !== "" && quantas === 0 && (
        <p className="recado aviso" role="status">
          Não encontrei mensagens com data e hora. Confira se colou do jeito que o WhatsApp exporta.
        </p>
      )}

      {autores.length > 0 && (
        <fieldset className="campo">
          <legend>
            {quantas} {quantas === 1 ? "mensagem" : "mensagens"}. Quem é você nesta conversa?
          </legend>
          <div className="opcoes">
            {autores.map((a) => (
              <label key={a} className="opcao">
                <input type="radio" name="consultor" value={a} checked={escolhido === a} onChange={() => setConsultor(a)} />
                {a}
              </label>
            ))}
            <label className="opcao">
              <input type="radio" name="consultor" value="" checked={escolhido === ""} onChange={() => setConsultor("")} />
              Não sei
            </label>
          </div>
        </fieldset>
      )}
    </>
  );
}

/** Colar ou importar a conversa. A IA lê só as mensagens novas (RN-17). */
export function NovaConversa({
  acao,
  nomeDoConsultor,
  exemplo,
  restantes,
}: {
  acao: Acao;
  nomeDoConsultor: string;
  exemplo: string;
  restantes: string;
}) {
  return (
    <Formulario acao={acao} botao="Salvar e ler" limparAoConcluir>
      <CamposDaConversa nomeDoConsultor={nomeDoConsultor} exemplo={exemplo} />
      <p className="suave">{restantes}</p>
    </Formulario>
  );
}
