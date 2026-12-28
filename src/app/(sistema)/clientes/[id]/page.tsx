import { Car, Lightbulb, MessageSquarePlus, Mic, PenLine, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { Avatar, Cabecalho, Cartao, EtiquetaDaTemperatura } from "@/componentes/base";
import { BotaoWhatsApp } from "@/componentes/botao-whatsapp";
import { Escolha } from "@/componentes/escolha";
import { Campo, Formulario } from "@/componentes/formulario";
import { LinhaDoTempo } from "@/componentes/linha-do-tempo";
import { Abas } from "@/componentes/abas";
import { ParteDaFicha } from "@/componentes/grupo-da-ficha";
import { MarcadoresDoCliente } from "@/componentes/marcadores";
import { OutrosVeiculos } from "@/componentes/outros-veiculos";
import { PreenchimentoDaFicha } from "@/componentes/preenchimento-da-ficha";
import { ProximoContato } from "@/componentes/proximo-contato";
import { TrazerNovidade } from "@/componentes/trazer-novidade";
import { TrilhaDeEtapas } from "@/componentes/trilha-de-etapas";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { type Etapa, estaAtiva, type MotivoPerda, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import { type GrupoDaFicha, preenchimento } from "@/motor/ficha";
import { grupoDoCliente, mensagemDoDia, motivoDoCliente } from "@/motor/hoje";
import type { Marcador } from "@/motor/marcadores";
import { formatarPlaca } from "@/motor/placa";
import { formatarTelefone } from "@/motor/telefone";
import { BotaoDeAcao } from "@/componentes/botao-de-acao";
import { NovaConversa } from "@/componentes/nova-conversa";
import { NovoAudio } from "@/componentes/novo-audio";
import { valorLegivel } from "@/componentes/valor-legivel";
import { ROTULO_CAMPO } from "@/componentes/linha-do-tempo";
import { conversaDeExemplo } from "@/motor/exemplo";
import { acrescentarVeiculo, marcarCliente, mudarEtapa, registrarContato, salvarGrupo, tirarVeiculo, transferirCliente } from "../acoes";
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
  const { data: cliente } = await banco.from("clientes").select("*, consultor:perfis!clientes_consultor_id_fkey(nome), clientes_marcadores(marcador_id), veiculos(id, marca, modelo, ano, placa)").eq("id", id).maybeSingle();
  if (!cliente) notFound();

  const hojeSp = hojeEmSaoPaulo();
  const [conversas, eventos, leituras, uso, consultores, doWhatsapp, tabela, marcadores] = await Promise.all([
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
    banco.from("marcadores").select("id, nome, cor").order("nome"),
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

  const ativo = estaAtiva(etapa);
  const editar = (grupo: GrupoDaFicha) => salvarGrupo.bind(null, id, grupo);
  const lista = (itens: string[]) => itens.length > 0 && itens.join(" · ");

  return (
    <div className="pagina">
      <div className="cartao ficha-topo">
        <Cabecalho
          avatar={<Avatar nome={cliente.nome} grande />}
          titulo={cliente.nome}
          voltar={{ href: "/clientes", rotulo: "Clientes" }}
          acao={<BotaoWhatsApp telefone={cliente.telefone} mensagem={mensagem} registrar={registrarContato.bind(null, id)} />}
        >
          <div className="etiquetas">
            <EtiquetaDaTemperatura temperatura={cliente.temperatura} />
            {estaEsfriando(doDia, hoje) && <span className="etiqueta esfriando">Esfriando</span>}
            {perfil.papel === "gestor" && cliente.consultor && <span className="etiqueta">Consultor: {cliente.consultor.nome}</span>}
            <MarcadoresDoCliente
              todos={(marcadores.data ?? []) as Marcador[]}
              marcados={cliente.clientes_marcadores.map((m) => m.marcador_id)}
              marcar={marcarCliente.bind(null, id)}
              podeCriar={perfil.papel === "gestor"}
            />
          </div>
        </Cabecalho>
        <TrilhaDeEtapas etapa={etapa} acao={mudarEtapa.bind(null, id)} />
      </div>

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
            abaDaEdicao="resumo"
            abas={[
              {
                id: "resumo",
                rotulo: "Resumo",
                conteudo: (
                  <>
                    <section className="cartao destaque" aria-labelledby="titulo-agora">
                      <h2 id="titulo-agora">Agora</h2>
                      {grupo ? <p className="motivo">{motivoDoCliente(doDia, grupo, hoje)}</p> : <p className="suave">Nada pendente para hoje.</p>}
                      {cliente.resumo && <p>{cliente.resumo}</p>}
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

                    <div className="partes">
                      <ParteDaFicha
                        grupo="contato"
                        titulo="Contato"
                        icone={<UserRound className="icone" aria-hidden />}
                        acao={editar("contato")}
                        valores={cliente}
                        linhas={[
                          { campo: "nome", rotulo: "Nome", valor: cliente.nome },
                          { campo: "telefone", rotulo: "WhatsApp", valor: cliente.telefone && <span className="telefone">{formatarTelefone(cliente.telefone)}</span> },
                          { campo: "email", rotulo: "E-mail", valor: cliente.email && <a href={`mailto:${cliente.email}`}>{cliente.email}</a> },
                          { campo: "cidade", rotulo: "Cidade", valor: [cliente.cidade, cliente.uf].filter(Boolean).join("/") },
                          { campo: "origem", rotulo: "De onde veio", valor: cliente.origem && valorLegivel("origem", cliente.origem) },
                        ]}
                      />
                      <ParteDaFicha
                        grupo="veiculo"
                        titulo="Veículo"
                        icone={<Car className="icone" aria-hidden />}
                        acao={editar("veiculo")}
                        valores={cliente}
                        linhas={[
                          { campo: "veiculo_modelo", rotulo: "Modelo", valor: [cliente.veiculo_marca, cliente.veiculo_modelo].filter(Boolean).join(" ") },
                          { campo: "veiculo_ano", rotulo: "Ano", valor: cliente.veiculo_ano },
                          { campo: "veiculo_placa", rotulo: "Placa", valor: cliente.veiculo_placa && <span className="placa">{formatarPlaca(cliente.veiculo_placa)}</span> },
                          { campo: "veiculo_cor", rotulo: "Cor", valor: cliente.veiculo_cor },
                          { campo: "veiculo_uso", rotulo: "Uso", valor: cliente.veiculo_uso && valorLegivel("veiculo_uso", cliente.veiculo_uso) },
                        ]}
                      >
                        <OutrosVeiculos veiculos={cliente.veiculos} acrescentar={acrescentarVeiculo.bind(null, id)} tirar={tirarVeiculo.bind(null, id)} />
                      </ParteDaFicha>
                    </div>

                    <ParteDaFicha
                      grupo="negocio"
                      titulo="O que se sabe"
                      icone={<Lightbulb className="icone" aria-hidden />}
                      acao={editar("negocio")}
                      valores={cliente}
                      linhas={[
                        { campo: "temperatura", rotulo: "Temperatura", valor: valorLegivel("temperatura", cliente.temperatura) },
                        { campo: "objecoes", rotulo: "Objeções", valor: lista(cliente.objecoes) },
                        { campo: "interesses", rotulo: "Interesses", valor: lista(cliente.interesses) },
                        { campo: "observacoes", rotulo: "Observações", valor: cliente.observacoes && <span className="observacoes">{cliente.observacoes}</span> },
                      ]}
                    />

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

                  </>
                ),
              },
              {
                id: "conversa",
                rotulo: "Conversa",
                conteudo: (
                  <>
                    {cliente.whatsapp_id && (
                      <Cartao titulo="WhatsApp do Prosa">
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
                      </Cartao>
                    )}

                    <TrazerNovidade
                      jeitos={[
                        {
                          id: "contar",
                          nome: "Contar",
                          apoio: "Com as suas palavras",
                          icone: <PenLine className="icone" aria-hidden />,
                          conteudo: (
                            <Formulario acao={contarAoProsa.bind(null, id)} botao="Contar ao Prosa" limparAoConcluir>
                              <Campo rotulo="Como foi" dica="Uma ligação, uma visita. O Prosa propõe a etapa, as objeções e o próximo passo; você confirma.">
                                <textarea name="texto" rows={4} maxLength={2000} placeholder="Ex.: liguei, achou a adesão cara, vai ver com a esposa e me responde sexta." />
                              </Campo>
                            </Formulario>
                          ),
                        },
                        {
                          id: "colar",
                          nome: "Trazer conversa",
                          apoio: "Colar ou importar",
                          icone: <MessageSquarePlus className="icone" aria-hidden />,
                          conteudo: (
                            <NovaConversa
                              acao={trazerConversa.bind(null, id)}
                              nomeDoConsultor={cliente.consultor?.nome ?? perfil.nome}
                              exemplo={conversaDeExemplo(cliente.nome, cliente.consultor?.nome ?? perfil.nome)}
                              restantes={textoRestantes}
                            />
                          ),
                        },
                        { id: "audio", nome: "Áudio", apoio: "Gravar ou enviar", icone: <Mic className="icone" aria-hidden />, conteudo: <NovoAudio acao={trazerAudio.bind(null, id)} /> },
                      ]}
                    />
                  </>
                ),
              },
              {
                id: "historico",
                rotulo: "Histórico",
                contador: (conversas.data ?? []).length,
                conteudo: (
                  <Cartao titulo="Histórico">
                    <LinhaDoTempo nomes={nomes} clienteId={id} lerDeNovo={lerDeNovo.bind(null, id)} conversas={conversas.data ?? []} eventos={eventos.data ?? []} leituras={leituras.data ?? []} />
                  </Cartao>
                ),
              },
            ]}
          />
        </div>

        <aside className="ficha-lateral">
          {ativo && <ProximoContato passo={cliente.proximo_passo} dia={cliente.proximo_contato_em} hora={cliente.proximo_contato_hora} hoje={hoje} acao={editar("retorno")} />}
          <PreenchimentoDaFicha {...preenchimento(cliente, ativo)} />

          {perfil.papel === "gestor" && (
            <Cartao titulo="Consultor">
              <Formulario acao={transferirCliente.bind(null, id)} botao="Passar o cliente">
                <Campo rotulo="Passar para" dica="O novo consultor vê o histórico inteiro; o antigo deixa de ver.">
                  <Escolha
                    rotulo="Passar para"
                    name="consultor_id"
                    buscar
                    valorInicial={cliente.consultor_id}
                    opcoes={[
                      ...(consultores.data ?? []).map((c) => ({ id: c.id, nome: c.nome, apoio: c.id === cliente.consultor_id ? "Atual" : undefined })),
                      ...((consultores.data ?? []).some((c) => c.id === cliente.consultor_id) ? [] : [{ id: cliente.consultor_id, nome: cliente.consultor?.nome ?? "Consultor", apoio: "Desativado" }]),
                    ].map((o) => ({ ...o, marca: <Avatar nome={o.nome} /> }))}
                  />
                </Campo>
              </Formulario>
            </Cartao>
          )}
        </aside>
      </div>
    </div>
  );
}
