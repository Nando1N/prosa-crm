import Link from "next/link";
import { TelaDeAviso } from "@/componentes/tela-de-aviso";

export const metadata = { title: "Página não encontrada · Prosa" };

export default function NaoEncontrado() {
  return (
    <main>
      <TelaDeAviso titulo="Esta página não existe" texto="Confira o endereço ou volte para o início.">
        <Link href="/" className="botao">
          Ir para o início
        </Link>
      </TelaDeAviso>
    </main>
  );
}
