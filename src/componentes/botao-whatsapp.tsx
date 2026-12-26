"use client";

import { useState, useTransition } from "react";
import { linkWhatsApp } from "@/motor/telefone";

/** RN-21: abre a conversa com a mensagem pronta numa aba nova e registra o contato. */
export function BotaoWhatsApp({
  telefone,
  mensagem,
  registrar,
  rotulo = "Chamar no WhatsApp",
}: {
  telefone: string | null;
  mensagem: string;
  registrar: (mensagem: string) => Promise<{ ok: boolean }>;
  rotulo?: string;
}) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState("");
  const link = telefone ? linkWhatsApp(telefone, mensagem) : null;

  if (!link) {
    return (
      <span className="botao-com-motivo">
        <button type="button" className="botao claro" disabled aria-describedby="sem-telefone">
          {rotulo}
        </button>
        <small id="sem-telefone" className="suave">
          Sem telefone
        </small>
      </span>
    );
  }

  return (
    <span className="botao-com-motivo">
      <a
        className="botao whatsapp"
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        aria-busy={pendente || undefined}
        onClick={() =>
          iniciar(async () => {
            const r = await registrar(mensagem);
            setAviso(r.ok ? "Contato registrado no histórico." : "Não foi possível registrar o contato.");
          })
        }
      >
        {rotulo}
      </a>
      {aviso && (
        <small role="status" className="suave">
          {aviso}
        </small>
      )}
    </span>
  );
}
