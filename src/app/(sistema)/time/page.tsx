import Link from "next/link";
import { carregarConsultores, carregarConversasTrazidas, carregarPaineis } from "@/banco/paineis";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Cabecalho, Cartao } from "@/componentes/base";
import { ResumoDaCarteira } from "@/componentes/painel/barras";
import { Classificacao } from "@/componentes/painel/classificacao";
import { Evolucao } from "@/componentes/painel/evolucao";
import { FiltrosDoPainel } from "@/componentes/painel/filtros";
import { MetasDoMes } from "@/componentes/painel/metas";
import { NumerosDoPainel, PrevisaoDoMes } from "@/componentes/painel/numeros";
import { RadarDoTime } from "@/componentes/painel/radar";
import { contarDias, hojeEmSaoPaulo, nomeDoMes } from "@/motor/datas";
import { ROTULO_ETAPA } from "@/motor/funil";
import { lerPeriodo } from "@/motor/periodos";
import { radarDoTime } from "@/motor/radar-do-time";
import { painelDoTime, precisaDeAtencao } from "@/motor/time";
import { salvarMetas } from "./acoes";

export const metadata = { title: "Painel · Prosa" };

/** RN-23, RN-30, RN-32 e RN-33: o time em números, o que mudou e o que pede atenção. */
export default async function Time({ searchParams }: PageProps<"/time">) {
  await exigirGestor();
  const [parametros, banco] = await Promise.all([searchParams, bancoDoUsuario()]);
  const hoje = hojeEmSaoPaulo();
  const escolhido = lerPeriodo(parametros, hoje);
  const consultores = await carregarConsultores(banco);
  const filtrado = consultores.find((c) => c.id === parametros.consultor);

  const [{ painel, comparado, doMes, clientes }, conversas] = await Promise.all([
    carregarPaineis(banco, escolhido, hoje, consultores, filtrado?.id),
    carregarConversasTrazidas(banco, hoje),
  ]);
  const nomes = new Map(consultores.map((c) => [c.id, c.nome]));
  const atencao = precisaDeAtencao(clientes, hoje).slice(0, 5);

  return (
    <div className="pagina">
      <Cabecalho titulo="Painel" apoio={filtrado ? `Só ${filtrado.nome}.` : "O time todo, com o que mudou."} />
      <FiltrosDoPainel base="/time" escolhido={escolhido} hoje={hoje} consultores={consultores} consultor={filtrado?.id} />
      <NumerosDoPainel p={painel} antes={comparado} />
      <RadarDoTime avisos={radarDoTime({ clientes, nomes, painelDoMes: doMes }, hoje)} consultorId={filtrado?.id} />
      <div className="painel-grade">
        <Cartao titulo="Evolução">
          <Evolucao key={`${escolhido.periodo.inicio}${escolhido.periodo.fim}`} pontos={painel.evolucao} emCurso={escolhido.periodo.fim === hoje} />
        </Cartao>
        <div className="pilha">
          <MetasDoMes mes={nomeDoMes(hoje)} p={doMes} geral={filtrado?.nome ?? "Time"} salvar={filtrado ? undefined : salvarMetas} />
          <PrevisaoDoMes p={doMes} />
        </div>
      </div>
      <Classificacao resultados={painel.porConsultor} carteiras={painelDoTime(consultores, clientes, conversas, hoje)} />
      <ResumoDaCarteira p={painel} consultorId={filtrado?.id} />
      {atencao.length > 0 && (
        <Cartao titulo="Quentes que estão esfriando">
          <ul className="lista-clientes">
            {atencao.map((c) => (
              <li key={c.id}>
                <Link href={`/clientes/${c.id}`} className="cartao cliente-linha">
                  <div>
                    <strong>{c.nome}</strong>
                    <p className="suave">
                      {nomes.get(c.consultorId) ?? "Consultor desativado"} · {ROTULO_ETAPA[c.etapa]}
                    </p>
                  </div>
                  <span className="etiquetas">
                    <span className="etiqueta esfriando">{contarDias(c.diasParado)} sem conversa</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </div>
  );
}
