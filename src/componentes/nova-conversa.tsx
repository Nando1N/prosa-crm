"use client";

import { UserPlus } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { listarAutores, recortarRecentes, separarMensagens } from "@/motor/whatsapp";
import { textoDoZip } from "@/motor/zip";
import { type ClienteParaSugerir, sugerirCliente } from "@/motor/sugerir-cliente";
import { formatarTelefone } from "@/motor/telefone";
import { Avatar } from "./base";
import { EntradaComMascara } from "./entradas";
import { Escolha } from "./escolha";
import { type Acao, Campo, Formulario } from "./formulario";

const TAMANHO_MAXIMO_ARQUIVO = 2_000_000;
/** O mesmo limite do servidor. */
const TAMANHO_MAXIMO_TEXTO = 30_000;
const AVISO_CORTE = " A conversa é longa: ficaram as mensagens mais recentes.";
/** O .zip com mídia pode ser grande, mas é lido no próprio aparelho: só o texto sai dele. */
const TAMANHO_MAXIMO_ZIP = 200_000_000;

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

function CamposDaConversa({ nomeDoConsultor, exemplo, clientes }: { nomeDoConsultor: string; exemplo: string; clientes?: ClienteParaSugerir[] }) {
  const [texto, setTexto] = useState("");
  const [origem, setOrigem] = useState<"colada" | "arquivo">("colada");
  const [consultor, setConsultor] = useState("");
  const [avisoArquivo, setAvisoArquivo] = useState("");
  const [clienteEscolhido, setClienteEscolhido] = useState<string | null>(null);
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
      setClienteEscolhido(null);
    };
    form.addEventListener("reset", limpar);
    return () => form.removeEventListener("reset", limpar);
  }, []);

  function preencher(novo: string, deOnde: "colada" | "arquivo"): boolean {
    const { texto: recortado, cortou } = recortarRecentes(novo, TAMANHO_MAXIMO_TEXTO);
    if (area.current) area.current.value = recortado;
    setTexto(recortado);
    setOrigem(deOnde);
    setClienteEscolhido(null);
    return cortou;
  }

  return (
    <>
      <Campo
        rotulo="Conversa do WhatsApp"
        dica={
          <span id={idDica}>
            No WhatsApp: abra a conversa, toque em ⋮ ou no nome, <strong>Exportar conversa</strong>, e escolha o arquivo abaixo (.txt ou .zip, com
            ou sem mídia). Ou copie e cole as mensagens aqui.
          </span>
        }
      >
        <textarea
          ref={area}
          name="conversa"
          rows={7}
          maxLength={TAMANHO_MAXIMO_TEXTO}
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
          Escolher arquivo exportado
          <input
            type="file"
            accept=".txt,.zip,text/plain,application/zip"
            className="escondido"
            onChange={async (e) => {
              const arquivo = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!arquivo) return;
              const ehZip = /\.zip$/i.test(arquivo.name) || arquivo.type.includes("zip");
              if (arquivo.size > (ehZip ? TAMANHO_MAXIMO_ZIP : TAMANHO_MAXIMO_ARQUIVO)) {
                setAvisoArquivo("Arquivo grande demais. Exporte sem mídia ou cole só a parte mais recente.");
                return;
              }
              if (!ehZip) {
                const cortou = preencher(await arquivo.text(), "arquivo");
                setAvisoArquivo(`Arquivo carregado: ${arquivo.name}.${cortou ? AVISO_CORTE : ""}`);
                return;
              }
              setAvisoArquivo("Abrindo o .zip…");
              const r = await textoDoZip(new Uint8Array(await arquivo.arrayBuffer()));
              if (!r.ok) {
                setAvisoArquivo(r.erro);
                return;
              }
              const cortou = preencher(r.texto, "arquivo");
              setAvisoArquivo(`Conversa tirada do .zip: ${r.nome}. Fotos e áudios do .zip não saem do seu aparelho.${cortou ? AVISO_CORTE : ""}`);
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

      {clientes && autores.length > 0 && (
        <EscolhaDoCliente clientes={clientes} sugestao={sugerirCliente(autores, escolhido, clientes)} escolhido={clienteEscolhido} escolher={setClienteEscolhido} />
      )}
    </>
  );
}

/** De qual cliente é a conversa: a sugestão vem marcada, e a pessoa pode trocar. */
function EscolhaDoCliente({
  clientes,
  sugestao,
  escolhido,
  escolher,
}: {
  clientes: ClienteParaSugerir[];
  sugestao: ReturnType<typeof sugerirCliente>;
  escolhido: string | null;
  escolher: (id: string) => void;
}) {
  const sugerido = sugestao?.tipo === "existente" ? sugestao.clienteId : "novo";
  const valor = escolhido ?? sugerido;
  const nomeNovo = sugestao?.tipo === "novo" ? sugestao.nome : "";
  const telefoneNovo = sugestao?.tipo === "novo" && sugestao.telefone ? formatarTelefone(sugestao.telefone) : "";
  const ordenados = [...clientes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <>
      <Campo
        rotulo="De qual cliente é a conversa?"
        dica={
          sugestao?.tipo === "existente" && valor === sugerido
            ? `Sugerido pelo ${sugestao.por === "telefone" ? "número" : "nome"} que aparece na conversa. Confira.`
            : clientes.length === 0
              ? "Você ainda não tem clientes: a conversa cria o primeiro."
              : undefined
        }
      >
        <Escolha
          rotulo="De qual cliente é a conversa?"
          name="cliente"
          buscar
          valor={valor}
          aoEscolher={escolher}
          opcoes={[
            { id: "novo", nome: "Cliente novo", marca: <UserPlus className="icone" aria-hidden /> },
            ...ordenados.map((c) => ({ id: c.id, nome: c.nome, apoio: c.telefone ? formatarTelefone(c.telefone) : undefined, marca: <Avatar nome={c.nome} /> })),
          ]}
        />
      </Campo>
      {valor === "novo" && (
        <div className="grade-campos" key={`${nomeNovo}|${telefoneNovo}`}>
          <Campo rotulo="Nome do cliente novo">
            <input name="nome_novo" defaultValue={nomeNovo} required maxLength={80} autoComplete="off" />
          </Campo>
          <Campo rotulo="WhatsApp" dica="Com DDD. Opcional.">
            <EntradaComMascara mascara="telefone" name="telefone_novo" defaultValue={telefoneNovo} placeholder="(11) 98765-4321" />
          </Campo>
        </div>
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

/** Trazer conversa pelo menu: o Prosa sugere o cliente, ou cria um novo. */
export function TrazerConversa({
  acao,
  nomeDoConsultor,
  exemplo,
  restantes,
  clientes,
}: {
  acao: Acao;
  nomeDoConsultor: string;
  exemplo: string;
  restantes: string;
  clientes: ClienteParaSugerir[];
}) {
  return (
    <Formulario acao={acao} botao="Salvar e ler" limparAoConcluir>
      <CamposDaConversa nomeDoConsultor={nomeDoConsultor} exemplo={exemplo} clientes={clientes} />
      <p className="suave">{restantes}</p>
    </Formulario>
  );
}
