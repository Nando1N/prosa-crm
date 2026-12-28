"use client";

import Link from "next/link";
import { ImagePlus, SendHorizontal, Sparkles, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { FalaGuardada } from "@/banco/pergunta";
import type { Resposta } from "@/motor/pergunta";

type Retorno = Resposta & { usouIa: boolean };

/** Print de celular é grande: reduz para no máximo 2000 px e JPEG, no navegador, antes de mandar. */
async function reduzir(arquivo: File): Promise<File> {
  if (arquivo.size < 900_000) return arquivo;
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 2000 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext("2d")?.drawImage(imagem, 0, 0, tela.width, tela.height);
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.85));
  return blob ? new File([blob], arquivo.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : arquivo;
}

type Fala = { id: number; de: "voce" | "prosa"; texto: string; links?: Resposta["links"]; usouIa?: boolean };

/** As conversas guardadas viram falas na tela, da mais antiga para a mais nova. */
function falasDoHistorico(historico: FalaGuardada[]): Fala[] {
  return historico.flatMap((h) => [
    { id: -h.id * 2, de: "voce" as const, texto: h.pergunta },
    { id: -h.id * 2 - 1, de: "prosa" as const, texto: h.resposta, links: h.links, usouIa: h.usouIa },
  ]);
}

/**
 * RN-38: o chat do Pergunte ao Prosa. Cada pergunta vai sozinha para o servidor
 * (gasta pouco) e fica no histórico de quem perguntou, que abre aqui de novo.
 */
export function ChatDoProsa({
  acao,
  acaoPrint,
  boasVindas,
  sugestoes,
  historico = [],
  compacto = false,
}: {
  acao: (texto: string) => Promise<Retorno>;
  /** RN-39: o print da conversa. Sem ela, o botão de print não aparece. */
  acaoPrint?: (dados: FormData) => Promise<Retorno>;
  boasVindas: string;
  sugestoes: string[];
  historico?: FalaGuardada[];
  /** No painel flutuante: sem a moldura de cartão, ocupando a altura toda. */
  compacto?: boolean;
}) {
  const [falas, setFalas] = useState<Fala[]>(() => [{ id: 0, de: "prosa", texto: boasVindas }, ...falasDoHistorico(historico)]);
  const [verSugestoes, setVerSugestoes] = useState(historico.length === 0);
  const [texto, setTexto] = useState("");
  const [prints, setPrints] = useState<File[]>([]);
  const escolher = useRef<HTMLInputElement>(null);
  const [pensando, comecar] = useTransition();
  const fim = useRef<HTMLLIElement>(null);
  const proximo = useRef(1);

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [falas, pensando]);

  function perguntar(pergunta: string) {
    const limpa = pergunta.trim();
    const anexos = prints;
    if ((!limpa && !anexos.length) || pensando) return;
    const rotulo = anexos.length ? `📷 ${anexos.length === 1 ? "1 print" : `${anexos.length} prints`}${limpa ? `\n${limpa}` : ""}` : limpa;
    setFalas((f) => [...f, { id: proximo.current++, de: "voce", texto: rotulo }]);
    setTexto("");
    setPrints([]);
    setVerSugestoes(false);
    comecar(async () => {
      let r: Retorno;
      if (anexos.length && acaoPrint) {
        const dados = new FormData();
        for (const a of await Promise.all(anexos.map(reduzir))) dados.append("print", a);
        dados.append("texto", limpa);
        r = await acaoPrint(dados);
      } else {
        r = await acao(limpa);
      }
      setFalas((f) => [...f, { id: proximo.current++, de: "prosa", texto: r.texto, links: r.links, usouIa: r.usouIa }]);
    });
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    perguntar(texto);
  }

  return (
    <section className={`${compacto ? "" : "cartao "}chat-do-prosa${compacto ? " compacto" : ""}`} aria-label="Conversa com o Prosa">
      <ol className="chat-falas" aria-live="polite">
        {falas.map((f) => (
          <li key={f.id} className={`chat-fala ${f.de === "voce" ? "da-pessoa" : "do-prosa"}`}>
            {f.de === "prosa" && (
              <span className="chat-autor">
                <Sparkles aria-hidden size={14} /> Prosa
              </span>
            )}
            <span className="chat-texto">{f.texto}</span>
            {f.links && f.links.length > 0 && (
              <span className="chat-links">
                {f.links.map((l) => (
                  <Link key={l.href + l.rotulo} href={l.href} className="botao pequeno claro">
                    {l.rotulo}
                  </Link>
                ))}
              </span>
            )}
            {f.usouIa && <small className="suave">Usou a IA: conta 1 leitura do dia.</small>}
          </li>
        ))}
        {pensando && falas.at(-1)?.de === "voce" && (
          <li className="chat-fala do-prosa" aria-busy>
            <span className="chat-texto suave">Pensando…</span>
          </li>
        )}
        <li ref={fim} aria-hidden className="chat-fim" />
      </ol>

      {!verSugestoes && !pensando && (
        <button type="button" className="botao pequeno claro chat-mais-ideias" onClick={() => setVerSugestoes(true)}>
          <Sparkles aria-hidden size={14} /> Ideias de pergunta
        </button>
      )}
      {verSugestoes && (
        <div className="chat-sugestoes" role="group" aria-label="Sugestões de pergunta">
          {sugestoes.map((s) => (
            <button key={s} type="button" className="botao pequeno claro" onClick={() => perguntar(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {prints.length > 0 && (
        <div className="chat-anexos">
          <span>{prints.length === 1 ? "1 print escolhido" : `${prints.length} prints escolhidos`}. Escreva o nome do cliente junto, se quiser.</span>
          <button type="button" className="botao pequeno claro" onClick={() => setPrints([])} aria-label="Tirar os prints">
            <X aria-hidden size={16} />
          </button>
        </div>
      )}

      <form className="chat-envio" onSubmit={enviar}>
        {acaoPrint && (
          <>
            <input
              ref={escolher}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="escondido"
              id="print-da-conversa"
              aria-label="Print da conversa do WhatsApp"
              tabIndex={-1}
              onChange={(e) => {
                setPrints(Array.from(e.target.files ?? []).slice(0, 4));
                e.target.value = "";
              }}
            />
            <button type="button" className="botao claro" onClick={() => escolher.current?.click()} aria-label="Mandar print da conversa" disabled={pensando}>
              <ImagePlus aria-hidden size={18} />
            </button>
          </>
        )}
        <label htmlFor="pergunta" className="escondido">
          Sua pergunta
        </label>
        <textarea
          id="pergunta"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              perguntar(texto);
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Ex.: quem vendeu mais este mês?"
        />
        <button className="botao" disabled={pensando || (!texto.trim() && !prints.length)} aria-label="Enviar">
          <SendHorizontal aria-hidden size={18} />
        </button>
      </form>
    </section>
  );
}
