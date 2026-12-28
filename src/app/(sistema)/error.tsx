"use client";

import Link from "next/link";
import { useEffect } from "react";
import { TelaDeAviso } from "@/componentes/tela-de-aviso";

export default function Erro({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <TelaDeAviso titulo="Esta tela não carregou" texto="Nada do que você salvou se perdeu. Pode ter sido a conexão: tente de novo.">
      <button type="button" className="botao" onClick={() => retry()}>
        Tentar de novo
      </button>
      <Link href="/" className="botao claro">
        Ir para o início
      </Link>
    </TelaDeAviso>
  );
}
