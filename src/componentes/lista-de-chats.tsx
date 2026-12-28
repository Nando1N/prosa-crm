"use client";

import { ChevronDown, MessageSquareText, Plus } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import type { GrupoDeChats } from "@/motor/chat";

type Chat = { id: string; titulo: string };

/**
 * RN-42: as conversas com o Prosa, por dia, e o botão de começar outra.
 * No celular a lista fica recolhida, para a conversa ficar com a tela.
 */
export function ListaDeChats({ grupos, atual, rodape }: { grupos: { grupo: GrupoDeChats; chats: Chat[] }[]; atual: string | null; rodape?: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const total = grupos.reduce((t, g) => t + g.chats.length, 0);
  return (
    <aside className="conversas-do-prosa" data-aberta={aberta || undefined}>
      <div className="conversas-topo">
        <Link href="/pergunte" className="botao" aria-current={atual ? undefined : "page"} onClick={() => setAberta(false)}>
          <Plus className="icone" aria-hidden /> Nova conversa
        </Link>
        <button type="button" className="botao claro conversas-abrir" aria-expanded={aberta} aria-controls="suas-conversas" onClick={() => setAberta((a) => !a)}>
          Conversas{total > 0 && ` (${total})`} <ChevronDown className="icone" aria-hidden />
        </button>
      </div>
      <nav id="suas-conversas" aria-label="Suas conversas">
        {total === 0 ? (
          <p className="suave conversas-vazio">
            <MessageSquareText className="icone" aria-hidden /> Suas conversas aparecem aqui.
          </p>
        ) : (
          grupos.map((g) => (
            <section key={g.grupo}>
              <h2>{g.grupo}</h2>
              <ul>
                {g.chats.map((c) => (
                  <li key={c.id}>
                    <Link href={`/pergunte?c=${c.id}`} aria-current={c.id === atual ? "page" : undefined} title={c.titulo} onClick={() => setAberta(false)}>
                      {c.titulo}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {rodape}
      </nav>
    </aside>
  );
}
