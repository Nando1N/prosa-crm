"use client";

import { TelaDeAviso } from "@/componentes/tela-de-aviso";
import "./globals.css";

/** A última rede: quando nem a moldura do sistema carregou. */
export default function ErroGeral({ retry }: { error: Error; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body>
        <title>Algo deu errado · Prosa</title>
        <main>
          <TelaDeAviso titulo="O Prosa não abriu" texto="Nada do que você salvou se perdeu. Tente de novo em instantes.">
            <button type="button" className="botao" onClick={() => retry()}>
              Tentar de novo
            </button>
          </TelaDeAviso>
        </main>
      </body>
    </html>
  );
}
