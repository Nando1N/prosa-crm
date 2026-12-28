"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Busca de novo a cada poucos segundos, com a aba visível: a mensagem do WhatsApp aparece sem recarregar. */
export function AtualizarSozinho({ segundos = 6 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, segundos * 1000);
    return () => clearInterval(id);
  }, [router, segundos]);
  return null;
}
