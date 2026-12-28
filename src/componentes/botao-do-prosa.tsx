"use client";

import { MessageCircleMore, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FalaGuardada } from "@/banco/pergunta";
import type { Resposta } from "@/motor/pergunta";
import { ChatDoProsa } from "./chat-do-prosa";

type Retorno = Resposta & { usouIa: boolean; chatId?: string | null };

/**
 * RN-38: "Vamos bater uma prosa?" O botão fixo no canto, em toda tela, que abre o
 * chat do Prosa num painel. O histórico vem do banco quando o painel abre.
 */
export function BotaoDoProsa({
  acao,
  acaoPrint,
  historico,
  boasVindas,
  sugestoes,
}: {
  acao: (texto: string, chatId?: string | null) => Promise<Retorno>;
  acaoPrint?: (dados: FormData) => Promise<Retorno>;
  /** A conversa usada por último e as falas dela (RN-42). */
  historico: () => Promise<{ chatId: string | null; falas: FalaGuardada[] }>;
  boasVindas: string;
  sugestoes: string[];
}) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const [conversa, setConversa] = useState<{ chatId: string | null; falas: FalaGuardada[] } | null>(null);
  const painel = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = painel.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  async function abrir() {
    setAberto(true);
    // A cada abertura, o histórico de novo: inclui o que foi perguntado na tela Pergunte.
    setConversa(null);
    try {
      setConversa(await historico());
    } catch {
      setConversa({ chatId: null, falas: [] });
    }
  }

  // Na própria tela do Pergunte, o chat já está aberto.
  if (caminho.startsWith("/pergunte")) return null;

  return (
    <>
      <button type="button" className="botao-do-prosa" onClick={abrir} aria-haspopup="dialog" aria-expanded={aberto}>
        <MessageCircleMore aria-hidden size={22} />
        <span>Vamos bater uma prosa?</span>
      </button>
      <dialog ref={painel} className="painel-do-prosa" aria-label="Prosa, seu assistente" onClose={() => setAberto(false)}>
        <header>
          <strong>Bater uma prosa</strong>
          <Link href="/pergunte" className="botao claro pequeno" onClick={() => setAberto(false)}>
            Todas as conversas
          </Link>
          <button type="button" className="botao claro pequeno" onClick={() => setAberto(false)} aria-label="Fechar">
            <X aria-hidden size={18} />
          </button>
        </header>
        {aberto &&
          (conversa === null ? (
            <p className="suave">Abrindo a conversa…</p>
          ) : (
            <ChatDoProsa acao={acao} acaoPrint={acaoPrint} boasVindas={boasVindas} sugestoes={sugestoes} historico={conversa.falas} chatId={conversa.chatId} compacto />
          ))}
      </dialog>
    </>
  );
}
