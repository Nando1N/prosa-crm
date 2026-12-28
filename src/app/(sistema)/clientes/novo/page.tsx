import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { CamposDaFicha } from "@/componentes/campos-da-ficha";
import { Formulario } from "@/componentes/formulario";
import { cadastrarCliente } from "../acoes";

export const metadata = { title: "Novo cliente · Prosa" };

export default async function NovoCliente() {
  await exigirPerfil();
  return (
    <div className="pagina estreita">
      <Cabecalho titulo="Novo cliente" apoio="Só o nome é obrigatório. O resto o Prosa preenche quando você colar a conversa." voltar={{ href: "/clientes", rotulo: "Clientes" }} />
      <section className="cartao">
        <Formulario acao={cadastrarCliente} botao="Cadastrar" avisarAoSair>
          <CamposDaFicha />
        </Formulario>
      </section>
    </div>
  );
}
