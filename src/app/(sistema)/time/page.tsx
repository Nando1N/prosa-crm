import Link from "next/link";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirGestor } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { contarDias, hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { ROTULO_ETAPA } from "@/motor/funil";
import { painelDoTime, precisaDeAtencao } from "@/motor/time";

export const metadata = { title: "Time · Prosa" };

/** RN-23: como está a carteira de cada consultor, e quem precisa de atenção agora. */
export default async function Time() {
  await exigirGestor();
  const banco = await bancoDoUsuario();
  const hoje = hojeEmSaoPaulo();
  const inicioDoMes = `${hoje.slice(0, 7)}-01T00:00:00-03:00`;
  const seteDias = `${somarDias(hoje, -6)}T00:00:00-03:00`;

  const [pessoas, clientes, conversas, fechamentos] = await Promise.all([
    banco.from("perfis").select("id, nome").eq("papel", "consultor").eq("ativo", true).order("nome"),
    banco.from("clientes").select("*"),
    banco.from("conversas").select("autor_id, criada_em").in("origem", ["colada", "arquivo", "audio"]).gte("criada_em", seteDias),
    banco.from("eventos").select("em, cliente:clientes(consultor_id)").eq("tipo", "etapa").eq("detalhe->>para", "fechado").gte("em", inicioDoMes),
  ]);
  if (pessoas.error || clientes.error) throw new Error("Não foi possível carregar o time.");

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
          <h1>Time</h1>
          <p className="suave">
            {totais.ativos} clientes ativos · {totais.esfriando} esfriando · {totais.fechados} {totais.fechados === 1 ? "fechado" : "fechados"} no mês
          </p>
        </div>
      </header>

      <section className="cartao" aria-labelledby="titulo-consultores">
        <h2 id="titulo-consultores">Por consultor</h2>
        {linhas.length === 0 ? (
          <p className="suave">Nenhum consultor ativo. Crie um em Pessoas.</p>
        ) : (
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Consultor</th>
                  <th scope="col">Ativos</th>
                  <th scope="col">Atrasados</th>
                  <th scope="col">Esfriando</th>
                  <th scope="col">Fechados no mês</th>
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
                    <td data-rotulo="Ativos">{l.ativos}</td>
                    <td data-rotulo="Atrasados" className={l.atrasados ? "numero-alerta" : ""}>{l.atrasados}</td>
                    <td data-rotulo="Esfriando" className={l.esfriando ? "numero-alerta" : ""}>{l.esfriando}</td>
                    <td data-rotulo="Fechados no mês">{l.fechadosNoMes}</td>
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
