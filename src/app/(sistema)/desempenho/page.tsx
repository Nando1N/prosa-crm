import { redirect } from "next/navigation";
import { carregarPaineis } from "@/banco/paineis";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho, Cartao } from "@/componentes/base";
import { BarraDaMeta, ResumoDaCarteira } from "@/componentes/painel/barras";
import { Evolucao } from "@/componentes/painel/evolucao";
import { FiltrosDoPainel } from "@/componentes/painel/filtros";
import { NumerosDoPainel, PrevisaoDoMes } from "@/componentes/painel/numeros";
import { hojeEmSaoPaulo, nomeDoMes } from "@/motor/datas";
import { lerPeriodo } from "@/motor/periodos";

export const metadata = { title: "Meu desempenho · Prosa" };

/** RN-30 e RN-32: o mesmo painel do gestor, com os clientes do consultor (a RLS só deixa ver os dele). */
export default async function Desempenho({ searchParams }: PageProps<"/desempenho">) {
  const perfil = await exigirPerfil();
  if (perfil.papel === "gestor") redirect("/time");
  const [parametros, banco] = await Promise.all([searchParams, bancoDoUsuario()]);
  const hoje = hojeEmSaoPaulo();
  const escolhido = lerPeriodo(parametros, hoje);
  const { painel, comparado, doMes } = await carregarPaineis(banco, escolhido, hoje, [{ id: perfil.id, nome: perfil.nome }], perfil.id);

  return (
    <div className="pagina">
      <Cabecalho titulo="Meu desempenho" apoio="Só com os seus clientes." />
      <FiltrosDoPainel base="/desempenho" escolhido={escolhido} hoje={hoje} />
      <NumerosDoPainel p={painel} antes={comparado} />
      <div className="painel-grade">
        <Cartao titulo="Evolução">
          <Evolucao key={`${escolhido.periodo.inicio}${escolhido.periodo.fim}`} pontos={painel.evolucao} emCurso={escolhido.periodo.fim === hoje} />
        </Cartao>
        <div className="pilha">
          <Cartao titulo={`Minha meta de ${nomeDoMes(hoje)}`}>
            {doMes.meta ? <BarraDaMeta rotulo="Minhas vendas" resultado={doMes.vendas} meta={doMes.meta} /> : <p className="suave">O gestor ainda não definiu a sua meta.</p>}
          </Cartao>
          <PrevisaoDoMes p={doMes} />
        </div>
      </div>
      <ResumoDaCarteira p={painel} />
    </div>
  );
}
