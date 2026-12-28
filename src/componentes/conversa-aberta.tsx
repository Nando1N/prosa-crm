"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, useState } from "react";
import { ChatDoProsa } from "./chat-do-prosa";

/**
 * RN-42: a conversa aberta na tela do Pergunte. Trocar de conversa começa um chat limpo;
 * a conversa que nasce da primeira pergunta ganha endereço e entra na lista sem recomeçar,
 * para não levar embora o que a pessoa já está escrevendo.
 */
export function ConversaAberta(props: Omit<ComponentProps<typeof ChatDoProsa>, "aoResponder">) {
  const rota = useRouter();
  const [novas, setNovas] = useState(0);
  const [nascida, setNascida] = useState<{ id: string; chave: string } | null>(null);
  const atual = props.chatId ?? null;
  const chave = atual === null ? `nova-${novas}` : nascida?.id === atual ? nascida.chave : atual;

  return (
    <ChatDoProsa
      key={chave}
      {...props}
      aoResponder={(id, abriu) => {
        if (!abriu) return rota.refresh();
        setNascida({ id, chave });
        setNovas((n) => n + 1);
        rota.replace(`/pergunte?c=${id}`, { scroll: false });
      }}
    />
  );
}
