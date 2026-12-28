import Link from "next/link";
import { TelaDeAviso } from "@/componentes/tela-de-aviso";

/** RN-01: cliente de outro consultor também cai aqui, sem dizer que ele existe. */
export default function NaoEncontrado() {
  return (
    <TelaDeAviso titulo="Não encontramos isso aqui" texto="O cliente pode ter passado para outra pessoa, ou o endereço está incompleto.">
      <Link href="/clientes" className="botao">
        Ver clientes
      </Link>
      <Link href="/" className="botao claro">
        Ir para o início
      </Link>
    </TelaDeAviso>
  );
}
