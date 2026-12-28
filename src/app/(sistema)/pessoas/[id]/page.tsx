import Link from "next/link";
import { notFound } from "next/navigation";
import { carregarPaineis } from "@/banco/paineis";
import { carregarPessoas, emailDe } from "@/banco/pessoas";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Avatar, Cabecalho, Cartao } from "@/componentes/base";
import { BotaoDeAcao } from "@/componentes/botao-de-acao";
import { DadosDaPessoa } from "@/componentes/dados-da-pessoa";
import { NovaSenha } from "@/componentes/nova-senha";
import { BarraDaMeta, ResumoDaCarteira } from "@/componentes/painel/barras";
import { Evolucao } from "@/componentes/painel/evolucao";
import { FiltrosDoPainel } from "@/componentes/painel/filtros";
import { NumerosDoPainel, PrevisaoDoMes } from "@/componentes/painel/numeros";
import { PassarCarteira } from "@/componentes/passar-carteira";
import { hojeEmSaoPaulo, nomeDoMes } from "@/motor/datas";
import { lerPeriodo, type PeriodoEscolhido } from "@/motor/periodos";
import { eContaDeDemonstracao } from "@/motor/pessoa";
import { gerarSenha, mudarAcesso, passarCarteira, salvarPessoa } from "../acoes";

export const metadata = { title: "Pessoa · Prosa" };

async function DesempenhoDaPessoa({ pessoa, escolhido, hoje }: { pessoa: { id: string; nome: string }; escolhido: PeriodoEscolhido; hoje: string }) {
  const { painel, comparado, doMes } = await carregarPaineis(await bancoDoUsuario(), escolhido, hoje, [pessoa], pessoa.id);
  return (
    <>
      <FiltrosDoPainel base={`/pessoas/${pessoa.id}`} escolhido={escolhido} hoje={hoje} />
      <NumerosDoPainel p={painel} antes={comparado} />
      <div className="painel-grade">
        <Cartao titulo="Evolução">
          <Evolucao key={`${escolhido.periodo.inicio}${escolhido.periodo.fim}`} pontos={painel.evolucao} emCurso={escolhido.periodo.fim === hoje} />
        </Cartao>
        <div className="pilha">
          <Cartao titulo={`Meta de ${nomeDoMes(hoje)}`}>
            {doMes.meta ? (
              <BarraDaMeta rotulo="Vendas" resultado={doMes.vendas} meta={doMes.meta} />
            ) : (
              <p className="suave">
                Sem meta neste mês. <Link href="/time">Definir no Painel</Link>
              </p>
            )}
          </Cartao>
          <PrevisaoDoMes p={doMes} />
        </div>
      </div>
      <ResumoDaCarteira p={painel} consultorId={pessoa.id} />
    </>
  );
}

/** RN-35: uma pessoa do time: como ela vai, os dados, a carteira e o acesso. */
export default async function PessoaDoTime({ params, searchParams }: PageProps<"/pessoas/[id]">) {
  const gestor = await exigirGestor();
  const [{ id }, parametros, banco] = await Promise.all([params, searchParams, bancoDoUsuario()]);
  const [pessoas, email] = await Promise.all([carregarPessoas(banco), emailDe(id)]);
  const pessoa = pessoas.find((p) => p.id === id);
  if (!pessoa) notFound();
  const demonstracao = eContaDeDemonstracao(email);
  const souEu = id === gestor.id;
  const hoje = hojeEmSaoPaulo();
  const destinos = pessoas.filter((p) => p.ativo && p.papel === "consultor" && p.id !== id);

  return (
    <div className="pagina">
      <div className="topo-da-pessoa">
        <Avatar nome={pessoa.nome} grande />
        <Cabecalho titulo={pessoa.nome} voltar={{ href: "/pessoas", rotulo: "Pessoas" }} apoio={`${pessoa.papel === "gestor" ? "Gestor" : "Consultor"}${pessoa.ativo ? "" : " desativado"} · ${email ?? "sem e-mail"}`} />
      </div>
      {pessoa.papel === "consultor" && <DesempenhoDaPessoa pessoa={pessoa} escolhido={lerPeriodo(parametros, hoje)} hoje={hoje} />}
      <div className="painel-grade iguais">
        <Cartao titulo="Dados">
          <DadosDaPessoa acao={salvarPessoa.bind(null, id)} pessoa={pessoa} />
        </Cartao>
        {pessoa.ativos > 0 && (
          <Cartao titulo="Passar a carteira">
            <PassarCarteira nome={pessoa.nome} acao={passarCarteira.bind(null, id)} ativos={pessoa.ativos} destinos={destinos} />
          </Cartao>
        )}
        <Cartao titulo="Acesso">
          {souEu ? (
            <p className="suave">
              Este é você. A senha se troca em <Link href="/perfil">Meu perfil</Link>.
            </p>
          ) : demonstracao ? (
            <p className="suave">Acesso de demonstração: fica sempre ativo e com a mesma senha.</p>
          ) : (
            <div className="acoes">
              {pessoa.ativo && <NovaSenha nome={pessoa.nome} acao={gerarSenha.bind(null, id)} />}
              {pessoa.ativo ? (
                <BotaoDeAcao
                  acao={mudarAcesso.bind(null, id, false)}
                  rotulo="Desativar"
                  classe="perigo"
                  confirmar={`Desativar ${pessoa.nome}? O acesso é cortado na hora. Os clientes continuam no sistema para você passar a outra pessoa.`}
                />
              ) : (
                <BotaoDeAcao acao={mudarAcesso.bind(null, id, true)} rotulo="Reativar" />
              )}
            </div>
          )}
        </Cartao>
      </div>
    </div>
  );
}
