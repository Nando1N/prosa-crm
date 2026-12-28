"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { enderecoDaLista, faixaDaPagina, type FiltrosDaLista, TAMANHOS_DE_PAGINA } from "@/motor/lista-de-clientes";
import { Escolha } from "./escolha";

/** Onde se está na lista, quantos por página, e a anterior e a próxima. */
export function Paginacao({ filtros, pagina, total }: { filtros: FiltrosDaLista; pagina: number; total: number }) {
  const rota = useRouter();
  if (total <= TAMANHOS_DE_PAGINA[0]) return null;
  const paginas = Math.ceil(total / filtros.por);
  const passo = (para: number, nome: string, icone: React.ReactNode) =>
    para >= 1 && para <= paginas ? (
      <Link className="botao claro" href={enderecoDaLista({ ...filtros, pagina: para })} aria-label={nome}>
        {icone}
      </Link>
    ) : (
      <span className="botao claro" role="link" aria-disabled="true" aria-label={nome}>
        {icone}
      </span>
    );
  return (
    <nav className="paginacao" aria-label="Páginas">
      <div className="paginacao-por">
        <span className="suave">Por página</span>
        <Escolha
          rotulo="Clientes por página"
          opcoes={TAMANHOS_DE_PAGINA.map((n) => ({ id: String(n), nome: String(n) }))}
          valor={String(filtros.por)}
          aoEscolher={(n) => rota.push(enderecoDaLista({ ...filtros, por: Number(n), pagina: 1 }))}
        />
      </div>
      <p>{faixaDaPagina(pagina, filtros.por, total)}</p>
      <div className="paginacao-passos">
        {passo(pagina - 1, "Página anterior", <ChevronLeft className="icone" aria-hidden />)}
        {passo(pagina + 1, "Próxima página", <ChevronRight className="icone" aria-hidden />)}
      </div>
    </nav>
  );
}
