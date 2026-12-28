import Link from "next/link";
import { TelaDeAviso } from "@/componentes/tela-de-aviso";

export const metadata = { title: "Só para o gestor · Prosa" };

export default function SemAcesso() {
  return (
    <TelaDeAviso titulo="Esta parte é do gestor" texto="O seu acesso é de consultor. Se precisar de algo daqui, fale com o gestor do time.">
      <Link href="/" className="botao">
        Ir para o início
      </Link>
    </TelaDeAviso>
  );
}
