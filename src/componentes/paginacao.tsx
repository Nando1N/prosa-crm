import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

/** Anterior e próxima, com a posição escrita. Uma página só não mostra nada. */
export function Paginacao({ pagina, paginas, endereco }: { pagina: number; paginas: number; endereco: (pagina: number) => string }) {
  if (paginas <= 1) return null;
  return (
    <nav className="paginacao" aria-label="Páginas">
      {pagina > 1 && (
        <Link className="botao claro pequeno" href={endereco(pagina - 1)} rel="prev">
          <ChevronLeft className="icone" aria-hidden />
          Anterior
        </Link>
      )}
      <span className="suave">
        Página {pagina} de {paginas}
      </span>
      {pagina < paginas && (
        <Link className="botao claro pequeno" href={endereco(pagina + 1)} rel="next">
          Próxima
          <ChevronRight className="icone" aria-hidden />
        </Link>
      )}
    </nav>
  );
}
