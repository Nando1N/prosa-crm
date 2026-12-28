import Link from "next/link";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirGestor } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { contarDias, hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { carregarPainel } from "@/banco/paineis";
import { Campo, Formulario } from "@/componentes/formulario";
import { BarraDaMeta, EscolherPeriodo, GraficosDoPainel, NumerosDoPainel } from "@/componentes/painel";
import { ROTULO_ETAPA } from "@/motor/funil";
import { periodoDe, type TipoDePeriodo } from "@/motor/paineis";
import { painelDoTime, precisaDeAtencao } from "@/motor/time";
import { salvarMetas } from "./acoes";

export const metadata = { title: "Painel · Prosa" };

const NOME_DO_MES = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

/** RN-23 e RN-30: resultados do time, metas, gráficos, a carteira de cada consultor e quem precisa de atenção. */
export default async function Time({ searchParams }: PageProps<"/time">) {
  await exigirGestor();
  const banco = await bancoDoUsuario();
  const hoje = hojeEmSaoPaulo();
  const parametros = await searchParams;
  const tipo: TipoDePeriodo = parametros.periodo === "30d" || parametros.periodo === "90d" ? parametros.periodo : "mes";
  const periodo = periodoDe(tipo, hoje);
  const inicioDoMes = `${hoje.slice(0, 7)}-01T00:00:00-03:00`;
  const seteDias = `${somarDias(hoje, -6)}T00:00:00-03:00`;

  const [pessoas, clientes, conversas, fechamentos] = await Promise.all([
    banco.from("perfis").select("id, nome").eq("papel", "consultor").eq("ativo", true).order("nome"),
    banco.from("clientes").select("*"),
    banco.from("conversas").select("autor_id, criada_em").in("origem", ["colada", "arquivo", "audio"]).gte("criada_em", seteDias),
    banco.from("eventos").select("em, cliente:clientes(consultor_id)").eq("tipo", "etapa").eq("detalhe->>para", "fechado").gte("em", inicioDoMes),
  ]);
  if (pessoas.error || clientes.error) throw new Error("Não foi possível carregar o time.");
  const painel = await carregarPainel(banco, periodo, hoje, { consultores: pessoas.data ?? [], comMetas: tipo === "mes" });
  const resultado = new Map(painel.porConsultor.map((c) => [c.id, c]));
  const nomeDoMes = NOME_DO_MES.format(new Date(`${hoje.slice(0, 7)}-15T12:00:00Z`));

  const doTime = (clientes.data ?? []).map((c) => ({ ...paraClienteDoDia(c), consultorId: c.consultor_id }));
  const linhas = painelDoTime(
    pessoas.data ?? [],
    doTime,
    (conversas.data ?? []).map((c) => ({ autorId: c.autor_id, criadaEm: c.criada_em })),
    (fechamentos.data ?? []).flatMap((f) => (f.cliente ? [{ consultorId: f.cliente.consultor_id, em: f.em }] : [])),
    hoje,
  );
  const nomes = new Map((pessoas.data ?? []).map((p) => [p.id, p.nome]));
  const atencao = precisaDeAtencao(doTime, hoje);
  const totais = linhas.reduce(
    (t, l) => ({ ativos: t.ativos + l.ativos, esfriando: t.esfriando + l.esfriando, fechados: t.fechados + l.fechadosNoMes }),
    { ativos: 0, esfriando: 0, fechados: 0 },
  );

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <h1>Painel</h1>
          <p className="suave">
            {totais.ativos} clientes ativos · {totais.esfriando} esfriando · {totais.fechados} {totais.fechados === 1 ? "fechado" : "fechados"} no mês
          </p>
        </div>
      </header>

      <EscolherPeriodo atual={tipo} base="/time" />
      <NumerosDoPainel p={painel} periodo={tipo} />

      {tipo === "mes" && (
        <section className="cartao" aria-labelledby="titulo-metas">
          <h2 id="titulo-metas">Metas de vendas de {nomeDoMes}</h2>
          <div className="metas-do-mes">
            {painel.meta ? <BarraDaMeta rotulo="Time" resultado={painel.vendas} meta={painel.meta} /> : <p className="suave">O time ainda não tem meta neste mês.</p>}
            {painel.porConsultor.map((c) => (c.meta ? <BarraDaMeta key={c.id} rotulo={c.nome} resultado={c.vendas} meta={c.meta} /> : null))}
          </div>
          <details>
            <summary>Definir metas</summary>
            <Formulario acao={salvarMetas} botao="Salvar metas">
              <Campo rotulo="Meta do time (vendas no mês)" dica="Deixe vazio para tirar a meta.">
                <input name="meta_time" inputMode="numeric" defaultValue={painel.meta?.alvo ?? ""} />
              </Campo>
              {painel.porConsultor.map((c) => (
                <Campo key={c.id} rotulo={`Meta de ${c.nome}`}>
                  <input name={`meta_${c.id}`} inputMode="numeric" defaultValue={c.meta?.alvo ?? ""} />
                </Campo>
              ))}
            </Formulario>
          </details>
        </section>
      )}

      <GraficosDoPainel p={painel} />

      <section className="cartao" aria-labelledby="titulo-consultores">
        <h2 id="titulo-consultores">Por consultor</h2>
        <p className="suave">Leads, propostas, vendas e conversão no período escolhido; o resto, agora.</p>
        {linhas.length === 0 ? (
          <p className="suave">Nenhum consultor ativo. Crie um em Pessoas.</p>
        ) : (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Consultor</th>
                  <th scope="col">Leads</th>
                  <th scope="col">Propostas</th>
                  <th scope="col">Vendas</th>
                  <th scope="col">Conversão</th>
                  <th scope="col">Ativos</th>
                  <th scope="col">Atrasados</th>
                  <th scope="col">Esfriando</th>
                  <th scope="col">
                    Conversas trazidas <span className="suave">(7 dias)</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.consultor.id}>
                    <th scope="row">
                      <Link href={`/clientes?consultor=${l.consultor.id}`}>{l.consultor.nome}</Link>
                    </th>
                    <td data-rotulo="Leads">{resultado.get(l.consultor.id)?.leads ?? 0}</td>
                    <td data-rotulo="Propostas">{resultado.get(l.consultor.id)?.propostas ?? 0}</td>
                    <td data-rotulo="Vendas">
                      <span>
                        {resultado.get(l.consultor.id)?.vendas ?? 0}
                        {resultado.get(l.consultor.id)?.meta ? ` de ${resultado.get(l.consultor.id)?.meta?.alvo}` : ""}
                      </span>
                    </td>
                    <td data-rotulo="Conversão">{resultado.get(l.consultor.id)?.conversao == null ? "–" : `${resultado.get(l.consultor.id)?.conversao}%`}</td>
                    <td data-rotulo="Ativos">{l.ativos}</td>
                    <td data-rotulo="Atrasados" className={l.atrasados ? "numero-alerta" : ""}>{l.atrasados}</td>
                    <td data-rotulo="Esfriando" className={l.esfriando ? "numero-alerta" : ""}>{l.esfriando}</td>
                    <td data-rotulo="Conversas trazidas (7 dias)" className={l.conversas7Dias === 0 ? "numero-alerta" : ""}>{l.conversas7Dias}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="suave">Conversas trazidas mostram quem está usando o Prosa: conversa colada, importada ou áudio.</p>
      </section>

      <section className="cartao" aria-labelledby="titulo-atencao">
        <h2 id="titulo-atencao">
          Precisa de atenção <span className="contador">{atencao.length}</span>
        </h2>
        <p className="suave">Clientes quentes que estão esfriando, no time todo.</p>
        {atencao.length === 0 ? (
          <p>Nenhum cliente quente esfriando. Bom sinal.</p>
        ) : (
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
        )}
      </section>
    </div>
  );
}
