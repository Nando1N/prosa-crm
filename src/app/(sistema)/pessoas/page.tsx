import { carregarPessoas, emailsDoTime } from "@/banco/pessoas";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { CartaoDaPessoa } from "@/componentes/cartao-da-pessoa";
import { NovoUsuario } from "@/componentes/novo-usuario";
import { eContaDeDemonstracao } from "@/motor/pessoa";
import { criarConsultor, definirSenha, mudarAcesso, mudarFotoDe, salvarPessoa } from "./acoes";

export const metadata = { title: "Pessoas · Prosa" };

/** RN-03, RN-35 e RN-43: quem tem acesso, com a foto, os dados e a senha de cada um. */
export default async function Pessoas() {
  const gestor = await exigirGestor();
  const [pessoas, emails] = await Promise.all([carregarPessoas(await bancoDoUsuario()), emailsDoTime()]);
  const ativas = pessoas.filter((p) => p.ativo).length;
  return (
    <div className="pagina">
      <Cabecalho titulo="Pessoas" apoio={ativas === 1 ? "1 pessoa com acesso." : `${ativas} pessoas com acesso.`} acao={<NovoUsuario acao={criarConsultor} />} />
      <ul className="time-do-prosa" aria-label="Time">
        {pessoas.map((p) => {
          const email = emails.get(p.id) ?? null;
          return (
            <CartaoDaPessoa
              key={p.id}
              pessoa={{ ...p, email, souEu: p.id === gestor.id, demonstracao: eContaDeDemonstracao(email) }}
              acoes={{
                dados: salvarPessoa.bind(null, p.id),
                foto: mudarFotoDe.bind(null, p.id),
                senha: definirSenha.bind(null, p.id),
                desativar: mudarAcesso.bind(null, p.id, false),
                reativar: mudarAcesso.bind(null, p.id, true),
              }}
            />
          );
        })}
      </ul>
    </div>
  );
}
