import Link from "next/link";
import { exigirPerfil } from "@/banco/sessao";
import { CamposDaFicha } from "@/componentes/campos-da-ficha";
import { Formulario } from "@/componentes/formulario";
import { cadastrarCliente } from "../acoes";

export const metadata = { title: "Novo cliente · Prosa" };

export default async function NovoCliente() {
  await exigirPerfil();
  return (
    <div className="pagina estreita">
      <header className="cabecalho">
        <div>
          <Link href="/clientes" className="voltar">
            ← Clientes
          </Link>
          <h1>Novo cliente</h1>
          <p className="suave">Só o nome é obrigatório. O resto o Prosa preenche quando você colar a conversa.</p>
        </div>
      </header>
      <section className="cartao">
        <Formulario acao={cadastrarCliente} botao="Cadastrar" avisarAoSair>
          <CamposDaFicha />
        </Formulario>
      </section>
    </div>
  );
}
