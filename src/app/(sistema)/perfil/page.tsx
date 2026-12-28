import { LogOut } from "lucide-react";
import { exigirPerfil } from "@/banco/sessao";
import { sair } from "@/app/entrar/acoes";
import { Avatar, Cabecalho, Cartao } from "@/componentes/base";
import { DadosDaPessoa } from "@/componentes/dados-da-pessoa";
import { CampoSenha } from "@/componentes/entradas";
import { EscolherTema } from "@/componentes/escolher-tema";
import { Formulario } from "@/componentes/formulario";
import { eContaDeDemonstracao, MINIMO_DA_SENHA } from "@/motor/pessoa";
import { salvarPerfil, trocarSenha } from "./acoes";

export const metadata = { title: "Meu perfil · Prosa" };

/** RN-35: os dados, a aparência e a senha de quem entrou. */
export default async function MeuPerfil() {
  const perfil = await exigirPerfil();
  return (
    <div className="pagina estreita">
      <div className="topo-da-pessoa">
        <Avatar nome={perfil.nome} grande />
        <Cabecalho titulo={perfil.nome} apoio={`${perfil.papel === "gestor" ? "Gestor" : "Consultor"} · ${perfil.email}`} />
      </div>
      <Cartao titulo="Seus dados">
        <DadosDaPessoa acao={salvarPerfil} pessoa={perfil} />
      </Cartao>
      <Cartao titulo="Aparência">
        <EscolherTema />
      </Cartao>
      <Cartao titulo="Senha">
        {eContaDeDemonstracao(perfil.email) ? (
          <p className="suave">Este é um acesso de demonstração, usado por mais de uma pessoa. A senha dele não muda.</p>
        ) : (
          <Formulario acao={trocarSenha} botao="Trocar senha" limparAoConcluir>
            <div className="grade-campos">
              <CampoSenha rotulo="Senha atual" name="atual" autoComplete="current-password" required />
              <CampoSenha rotulo="Senha nova" name="nova" autoComplete="new-password" required minLength={MINIMO_DA_SENHA} dica={`Pelo menos ${MINIMO_DA_SENHA} caracteres.`} />
              <CampoSenha rotulo="Repita a senha nova" name="repetida" autoComplete="new-password" required />
            </div>
          </Formulario>
        )}
      </Cartao>
      <form action={sair}>
        <button className="botao claro">
          <LogOut className="icone" aria-hidden />
          Sair do Prosa
        </button>
      </form>
    </div>
  );
}
