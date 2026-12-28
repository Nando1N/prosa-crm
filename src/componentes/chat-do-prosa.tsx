"use client";

import Link from "next/link";
import { SendHorizontal, Sparkles } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { Resposta } from "@/motor/pergunta";
import { Pontos } from "./marca";

type Fala = { id: number; de: "voce" | "prosa"; texto: string; links?: Resposta["links"]; usouIa?: boolean };

/**
 * RN-38: o chat do Pergunte ao Prosa. A conversa fica só na tela (nada é
 * guardado), e cada pergunta vai sozinha para o servidor: gasta pouco.
 */
export function ChatDoProsa({
  acao,
  boasVindas,
  sugestoes,
}: {
  acao: (texto: string) => Promise<Resposta & { usouIa: boolean }>;
  boasVindas: string;
  sugestoes: string[];
}) {
  const [falas, setFalas] = useState<Fala[]>([{ id: 0, de: "prosa", texto: boasVindas }]);
  const [texto, setTexto] = useState("");
  const [pensando, comecar] = useTransition();
  const fim = useRef<HTMLLIElement>(null);
  const proximo = useRef(1);

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [falas, pensando]);

  function perguntar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa || pensando) return;
    setFalas((f) => [...f, { id: proximo.current++, de: "voce", texto: limpa }]);
    setTexto("");
    comecar(async () => {
      // Rede fora não pode levar a conversa embora: a falha vira resposta, e a pergunta volta ao campo.
      const r = await acao(limpa).catch(() => null);
      if (!r) setTexto((t) => t || limpa);
      setFalas((f) => [...f, { id: proximo.current++, de: "prosa", ...(r ?? { texto: "Não deu para responder agora. Sua pergunta voltou ao campo: tente de novo." }) }]);
    });
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    perguntar(texto);
  }

  return (
    <section className="cartao chat-do-prosa" aria-label="Conversa com o Prosa">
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
        {pensando && (
          <li className="chat-fala do-prosa" aria-busy>
            <span className="chat-texto suave">
              Pensando
              <Pontos />
            </span>
          </li>
        )}
        <li ref={fim} aria-hidden className="chat-fim" />
      </ol>

      {!pensando && (
        <div className="chat-sugestoes" role="group" aria-label="Sugestões de pergunta">
          {sugestoes.map((s) => (
            <button key={s} type="button" onClick={() => perguntar(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form className="chat-envio" onSubmit={enviar}>
        <label htmlFor="pergunta" className="so-leitor">
          Sua pergunta
        </label>
        <textarea
          id="pergunta"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              perguntar(texto);
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder="Escreva sua pergunta"
        />
        <button className="botao" disabled={pensando || !texto.trim()} aria-label="Enviar">
          <SendHorizontal aria-hidden size={18} />
        </button>
      </form>
    </section>
  );
}
