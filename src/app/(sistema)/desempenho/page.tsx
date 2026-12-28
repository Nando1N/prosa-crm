import { redirect } from "next/navigation";
import { carregarPainel } from "@/banco/paineis";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { BarraDaMeta, EscolherPeriodo, GraficosDoPainel, NumerosDoPainel } from "@/componentes/painel";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { periodoDe, type TipoDePeriodo } from "@/motor/paineis";

export const metadata = { title: "Meu desempenho · Prosa" };

/** RN-30: o mesmo painel do gestor, com os clientes do consultor (a RLS só deixa ver os dele). */
export default async function Desempenho({ searchParams }: PageProps<"/desempenho">) {
  const perfil = await exigirPerfil();
  if (perfil.papel === "gestor") redirect("/time");
  const parametros = await searchParams;
  const tipo: TipoDePeriodo = parametros.periodo === "30d" || parametros.periodo === "90d" ? parametros.periodo : "mes";
  const hoje = hojeEmSaoPaulo();
  const painel = await carregarPainel(await bancoDoUsuario(), periodoDe(tipo, hoje), hoje, { consultores: [{ id: perfil.id, nome: perfil.nome }], comMetas: tipo === "mes" });
  const minha = painel.porConsultor[0]?.meta ?? null;

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <h1>Meu desempenho</h1>
          <p className="suave">Seus leads, propostas e vendas. Só com os seus clientes.</p>
        </div>
      </header>
      <EscolherPeriodo atual={tipo} base="/desempenho" />
      {tipo === "mes" && minha && (
        <section className="cartao" aria-labelledby="titulo-minha-meta">
          <h2 id="titulo-minha-meta">Minha meta do mês</h2>
          <div className="metas-do-mes">
            <BarraDaMeta rotulo="Minhas vendas" resultado={painel.vendas} meta={minha} />
          </div>
        </section>
      )}
      <NumerosDoPainel p={painel} periodo={tipo} />
      <GraficosDoPainel p={painel} />
    </div>
  );
}
