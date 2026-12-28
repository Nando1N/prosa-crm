import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { CadastroEmPassos } from "@/componentes/cadastro-em-passos";
import { cadastrarCliente } from "../acoes";

export const metadata = { title: "Novo cliente · Prosa" };

export default async function NovoCliente() {
  await exigirPerfil();
  return (
    <div className="pagina">
      <Cabecalho titulo="Novo cliente" apoio="Só o nome é obrigatório. O resto o Prosa preenche quando você trouxer a conversa." voltar={{ href: "/clientes", rotulo: "Clientes" }} />
      <CadastroEmPassos acao={cadastrarCliente} />
    </div>
  );
}
