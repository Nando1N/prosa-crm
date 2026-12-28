import Link from "next/link";
import { notFound } from "next/navigation";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { BotaoWhatsApp } from "@/componentes/botao-whatsapp";
import { CamposDaFicha } from "@/componentes/campos-da-ficha";
import { Campo, Formulario } from "@/componentes/formulario";
import { LinhaDoTempo } from "@/componentes/linha-do-tempo";
import { Abas } from "@/componentes/abas";
import { MudarEtapa } from "@/componentes/mudar-etapa";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { type Etapa, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, ROTULO_TEMPERATURA, type MotivoPerda, type Temperatura } from "@/motor/funil";
import { grupoDoCliente, mensagemDoDia, motivoDoCliente } from "@/motor/hoje";
import { formatarTelefone } from "@/motor/telefone";
import { BotaoDeAcao } from "@/componentes/botao-de-acao";
import { NovaConversa } from "@/componentes/nova-conversa";
import { NovoAudio } from "@/componentes/novo-audio";
import { valorLegivel } from "@/componentes/valor-legivel";
import { ROTULO_CAMPO } from "@/componentes/linha-do-tempo";
import { conversaDeExemplo } from "@/motor/exemplo";
import { mudarEtapa, registrarContato, salvarFicha, transferirCliente } from "../acoes";
import { confirmarMudanca, contarAoProsa, lerDeNovo, recusarMudanca, trazerAudio, trazerConversa } from "../leitura-acoes";
import { consultarFipeDaFicha, mudarAtendimento, responderPeloWhatsapp } from "../whatsapp-acoes";
import { CartaoFipe } from "@/componentes/cartao-fipe";
import { ConversaWhatsapp } from "@/componentes/conversa-whatsapp";

/** A leitura pela IA, e mais ainda a transcrição de um áudio, pode levar quase um minuto. */
export const maxDuration = 60;

export async function generateMetadata({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const banco = await bancoDoUsuario();
  const { data } = await banco.from("clientes").select("nome").eq("id", id).maybeSingle();
  return { title: `${data?.nome ?? "Cliente"} · Prosa` };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function FichaDoCliente({ params }: PageProps<"/clientes/[id]">) {
  const perfil = await exigirPerfil();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const banco = await bancoDoUsuario();
  // RN-01: a RLS devolve vazio para cliente de outro consultor, e a tela diz "não encontrado".
  const { data: cliente } = await banco.from("clientes").select("*, consultor:perfis!clientes_consultor_id_fkey(nome)").eq("id", id).maybeSingle();
  if (!cliente) notFound();

  const hojeSp = hojeEmSaoPaulo();
  const [conversas, eventos, leituras, uso, consultores, doWhatsapp, tabela] = await Promise.all([
    banco.from("conversas").select("id, origem, texto, situacao, criada_em, autor:perfis(nome)").eq("cliente_id", id).order("criada_em", { ascending: false }).limit(50),
    banco.from("eventos").select("id, tipo, detalhe, em, autor:perfis(nome)").eq("cliente_id", id).order("em", { ascending: false }).limit(50),
    banco
      .from("leituras")
      .select("id, conversa_id, modelo, resumo, erro, criada_em, mudancas(id, campo, valor_anterior, valor_novo, trecho, situacao, motivo, criada_em)")
      .eq("cliente_id", id)
      .order("criada_em", { ascending: false })
      .limit(30),
    banco.from("uso_ia").select("leituras").eq("perfil_id", perfil.id).eq("dia", hojeSp).maybeSingle(),
    perfil.papel === "gestor"
      ? banco.from("perfis").select("id, nome").eq("papel", "consultor").eq("ativo", true).order("nome")
      : Promise.resolve({ data: [] as { id: string; nome: string }[] }),
    cliente.whatsapp_id
      ? banco
          .from("mensagens")
          .select("id, lado, autor_nome, texto, enviada_em, envio, envio_erro, automatica")
          .eq("cliente_id", id)
          .or("wamid.not.is.null,envio.not.is.null")
          .order("enviada_em", { ascending: false })
          .limit(40)
      : Promise.resolve({ data: [] }),
    banco.from("tabela_precos").select("ate_valor, mensalidade, adesao").order("ate_valor"),
  ]);

  const hoje = hojeSp;
  const nomes: Record<string, string> = Object.fromEntries((consultores.data ?? []).map((c) => [c.id, c.nome]));
  nomes[perfil.id] = perfil.papel === "consultor" ? "você" : perfil.nome;
  if (cliente.consultor && !nomes[cliente.consultor_id]) nomes[cliente.consultor_id] = cliente.consultor.nome;
  const limite = Number(process.env.IA_LIMITE_DIARIO ?? 15);
  const restantes = Math.max(limite - (uso.data?.leituras ?? 0), 0);
  const textoRestantes = !process.env.GEMINI_API_KEY
    ? "A leitura automática está desligada neste ambiente. A conversa fica salva como Não lida."
    : `Você ainda tem ${restantes} de ${limite} leituras da IA hoje. Só as mensagens novas contam.`;
  const doDia = paraClienteDoDia(cliente);
  const grupo = grupoDoCliente(doDia, hoje);
  const etapa = cliente.etapa as Etapa;
  const pendentes = (leituras.data ?? []).flatMap((l) => l.mudancas.filter((m) => m.situacao === "pendente").map((m) => ({ ...m, leituraId: l.id })));
  const mensagem = mensagemDoDia(doDia, grupo, cliente.consultor?.nome ?? perfil.nome);
  const semConversa = (conversas.data ?? []).length === 0;
  const janelaAberta = !!cliente.whatsapp_janela_ate && new Date(cliente.whatsapp_janela_ate).getTime() > new Date().getTime();

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <Link href="/clientes" className="voltar">
            ← Clientes
          </Link>
          <h1>{cliente.nome}</h1>
          <div className="etiquetas">
            <span className={`etiqueta etapa-${etapa}`}>{ROTULO_ETAPA[etapa]}</span>
            <span className={`etiqueta temperatura-${cliente.temperatura}`}>{ROTULO_TEMPERATURA[cliente.temperatura as Temperatura]}</span>
            {estaEsfriando(doDia, hoje) && <span className="etiqueta esfriando">Esfriando</span>}
            {perfil.papel === "gestor" && cliente.consultor && <span className="etiqueta">Consultor: {cliente.consultor.nome}</span>}
          </div>
        </div>
        <BotaoWhatsApp telefone={cliente.telefone} mensagem={mensagem} registrar={registrarContato.bind(null, id)} />
      </header>

      <div className="ficha">
        <div className="ficha-principal">
          {pendentes.length > 0 && (
            <section className="cartao alerta" aria-labelledby="titulo-pendentes">
              <h2 id="titulo-pendentes">Esperando sua confirmação</h2>
              <ul className="lista-mudancas">
                {pendentes.map((m) => (
                  <li key={m.id}>
                    <p className="motivo-mudanca">{m.motivo}</p>
                    <strong>{ROTULO_CAMPO[m.campo] ?? m.campo}:</strong>{" "}
                    {m.valor_anterior !== null && <s className="suave">{valorLegivel(m.campo, m.valor_anterior)}</s>} {m.valor_anterior !== null && "→ "}
                    {valorLegivel(m.campo, m.valor_novo)}
                    {m.trecho && (
                      <blockquote className="prova">
                        <span className="suave">Na conversa: </span>“{m.trecho}”
                      </blockquote>
                    )}
                    <div className="linha-de-botoes">
                      <BotaoDeAcao acao={confirmarMudanca.bind(null, m.id)} rotulo="Confirmar" classe="" />
                      <BotaoDeAcao acao={recusarMudanca.bind(null, m.id)} rotulo="Recusar" />
                      <Link href={`/clientes/${id}/leituras/${m.leituraId}`} className="suave">
                        Ver a leitura
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Abas
            inicial={semConversa || cliente.whatsapp_id ? "conversa" : "resumo"}
            abas={[
              {
                id: "resumo",
                rotulo: "Resumo",
                conteudo: (
                  <>
                    <section className="cartao destaque" aria-labelledby="titulo-agora">
                      <h2 id="titulo-agora">Agora</h2>
                      {grupo ? <p className="motivo">{motivoDoCliente(doDia, grupo, hoje)}</p> : <p className="suave">Nada pendente para hoje.</p>}
                      {cliente.proximo_passo && (
                        <p>
                          <strong>Próximo passo:</strong> {cliente.proximo_passo}
                          {cliente.proximo_contato_em && ` · ${cliente.proximo_contato_em.split("-").reverse().join("/")}`}
                        </p>
                      )}
                      {etapa === "perdido" && cliente.motivo_perda && (
                        <p>
                          <strong>Motivo da perda:</strong> {ROTULO_MOTIVO_PERDA[cliente.motivo_perda as MotivoPerda]}
                          {cliente.motivo_perda_texto && ` · ${cliente.motivo_perda_texto}`}
                        </p>
                      )}
                      {cliente.mensagem_sugerida && (
                        <div className="mensagem-pronta">
                          <strong>Mensagem pronta</strong>
                          <p>{cliente.mensagem_sugerida}</p>
                        </div>
                      )}
                    </section>

                    <CartaoFipe
                      nome={cliente.nome}
                      carro={cliente.veiculo_modelo && cliente.veiculo_ano ? `${cliente.veiculo_modelo} ${cliente.veiculo_ano}` : null}
                      fipe={
                        cliente.fipe_minimo && cliente.fipe_maximo && cliente.fipe_referencia
                          ? { minimo: cliente.fipe_minimo, maximo: cliente.fipe_maximo, versoes: cliente.fipe_versoes ?? 1, descricao: cliente.fipe_descricao, referencia: cliente.fipe_referencia }
                          : null
                      }
                      tabela={tabela.data ?? []}
                      consultar={consultarFipeDaFicha.bind(null, id)}
                    />

                    {(cliente.resumo || cliente.objecoes.length > 0 || cliente.interesses.length > 0) && (
                      <section className="cartao" aria-labelledby="titulo-resumo">
                        <h2 id="titulo-resumo">O que se sabe</h2>
                        {cliente.resumo && <p>{cliente.resumo}</p>}
                        {cliente.objecoes.length > 0 && (
                          <p>
                            <strong>Objeções:</strong> {cliente.objecoes.join(" · ")}
                          </p>
                        )}
                        {cliente.interesses.length > 0 && (
                          <p>
                            <strong>Interesses:</strong> {cliente.interesses.join(" · ")}
                          </p>
                        )}
                      </section>
                    )}
                  </>
                ),
              },
              {
                id: "conversa",
                rotulo: "Conversa",
                conteudo: (
                  <>
                    {cliente.whatsapp_id && (
                      <section className="cartao" aria-labelledby="titulo-whatsapp">
                        <h2 id="titulo-whatsapp">WhatsApp do Prosa</h2>
                        <ConversaWhatsapp
                          mensagens={[...(doWhatsapp.data ?? [])].reverse()}
                          atendimento={cliente.atendimento}
                          motivo={cliente.atendimento_motivo}
                          janelaAte={cliente.whatsapp_janela_ate}
                          janelaAberta={janelaAberta}
                          consultor={cliente.consultor?.nome ?? perfil.nome}
                          responder={responderPeloWhatsapp.bind(null, id)}
                          ligarAssistente={mudarAtendimento.bind(null, id, "assistente")}
                          assumir={mudarAtendimento.bind(null, id, "consultor")}
                        />
                      </section>
                    )}

                    <section className="cartao" aria-labelledby="titulo-conversa">
                      <h2 id="titulo-conversa">Trazer conversa do WhatsApp</h2>
                      <NovaConversa
                        acao={trazerConversa.bind(null, id)}
                        nomeDoConsultor={cliente.consultor?.nome ?? perfil.nome}
                        exemplo={conversaDeExemplo(cliente.nome, cliente.consultor?.nome ?? perfil.nome)}
                        restantes={textoRestantes}
                      />
                    </section>

                    <section className="cartao" aria-labelledby="titulo-audio">
                      <h2 id="titulo-audio">Áudio</h2>
                      <NovoAudio acao={trazerAudio.bind(null, id)} />
                    </section>
                  </>
                ),
              },
              {
                id: "historico",
                rotulo: "Histórico",
                contador: (conversas.data ?? []).length,
                conteudo: (
                  <section className="cartao" aria-labelledby="titulo-historico">
                    <h2 id="titulo-historico">Histórico</h2>
                    <LinhaDoTempo nomes={nomes} clienteId={id} lerDeNovo={lerDeNovo.bind(null, id)} conversas={conversas.data ?? []} eventos={eventos.data ?? []} leituras={leituras.data ?? []} />
                  </section>
                ),
              },
            ]}
          />
        </div>

        <aside className="ficha-lateral">
          <section className="cartao" aria-labelledby="titulo-etapa">
            <h2 id="titulo-etapa">Etapa</h2>
            <MudarEtapa acao={mudarEtapa.bind(null, id)} etapaAtual={etapa} />
          </section>

          {perfil.papel === "gestor" && (
            <section className="cartao" aria-labelledby="titulo-transferir">
              <h2 id="titulo-transferir">Consultor</h2>
              <Formulario acao={transferirCliente.bind(null, id)} botao="Passar o cliente">
                <Campo rotulo="Passar para" dica="O novo consultor vê o histórico inteiro; o antigo deixa de ver.">
                  <select name="consultor_id" defaultValue={cliente.consultor_id}>
                    {(consultores.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.id === cliente.consultor_id ? " (atual)" : ""}
                      </option>
                    ))}
                    {!(consultores.data ?? []).some((c) => c.id === cliente.consultor_id) && (
                      <option value={cliente.consultor_id}>{cliente.consultor?.nome ?? "Consultor"} (desativado)</option>
                    )}
                  </select>
                </Campo>
              </Formulario>
            </section>
          )}

          <section className="cartao" aria-labelledby="titulo-contar">
            <h2 id="titulo-contar">Contar ao Prosa</h2>
            <Formulario acao={contarAoProsa.bind(null, id)} botao="Contar ao Prosa" limparAoConcluir>
              <Campo rotulo="Como foi" dica="Uma ligação, uma visita, com as suas palavras. O Prosa propõe a etapa, as objeções e o próximo passo; você confirma.">
                <textarea name="texto" rows={3} maxLength={2000} placeholder="Ex.: liguei, achou a adesão cara, vai ver com a esposa e me responde sexta." />
              </Campo>
            </Formulario>
          </section>

          <details className="cartao">
            <summary>
              <h2>Editar ficha</h2>
            </summary>
            <Formulario acao={salvarFicha.bind(null, id)} botao="Salvar ficha" avisarAoSair>
              <CamposDaFicha valores={cliente} telefoneFormatado={cliente.telefone ? formatarTelefone(cliente.telefone) : ""} />
            </Formulario>
          </details>
        </aside>
      </div>
    </div>
  );
}
