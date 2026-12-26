import Link from "next/link";
import { notFound } from "next/navigation";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { BotaoWhatsApp } from "@/componentes/botao-whatsapp";
import { CamposDaFicha } from "@/componentes/campos-da-ficha";
import { Campo, Formulario } from "@/componentes/formulario";
import { LinhaDoTempo } from "@/componentes/linha-do-tempo";
import { MudarEtapa } from "@/componentes/mudar-etapa";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { type Etapa, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, ROTULO_TEMPERATURA, type MotivoPerda, type Temperatura } from "@/motor/funil";
import { grupoDoCliente, motivoDoCliente } from "@/motor/hoje";
import { formatarTelefone } from "@/motor/telefone";
import { anotar, mudarEtapa, registrarContato, salvarFicha } from "../acoes";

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

  const [conversas, eventos, leituras] = await Promise.all([
    banco.from("conversas").select("id, origem, texto, situacao, criada_em, autor:perfis(nome)").eq("cliente_id", id).order("criada_em", { ascending: false }).limit(50),
    banco.from("eventos").select("id, tipo, detalhe, em, autor:perfis(nome)").eq("cliente_id", id).order("em", { ascending: false }).limit(50),
    banco
      .from("leituras")
      .select("id, conversa_id, modelo, resumo, erro, criada_em, mudancas(id, campo, valor_anterior, valor_novo, trecho, situacao, motivo)")
      .eq("cliente_id", id)
      .order("criada_em", { ascending: false })
      .limit(30),
  ]);

  const hoje = hojeEmSaoPaulo();
  const doDia = paraClienteDoDia(cliente);
  const grupo = grupoDoCliente(doDia, hoje);
  const etapa = cliente.etapa as Etapa;
  const pendentes = (leituras.data ?? []).flatMap((l) => l.mudancas.filter((m) => m.situacao === "pendente"));
  const mensagem = cliente.mensagem_sugerida ?? `Oi, ${cliente.nome.split(" ")[0]}! Tudo bem?`;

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

          {pendentes.length > 0 && (
            <section className="cartao alerta" aria-labelledby="titulo-pendentes">
              <h2 id="titulo-pendentes">Esperando sua confirmação</h2>
              <ul className="lista-simples">
                {pendentes.map((m) => (
                  <li key={m.id}>
                    <strong>{m.motivo}</strong>: {m.campo} → {String(m.valor_novo)} <q>{m.trecho}</q>
                  </li>
                ))}
              </ul>
            </section>
          )}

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

          <section className="cartao" aria-labelledby="titulo-historico">
            <h2 id="titulo-historico">Histórico</h2>
            <LinhaDoTempo conversas={conversas.data ?? []} eventos={eventos.data ?? []} leituras={leituras.data ?? []} />
          </section>
        </div>

        <aside className="ficha-lateral">
          <section className="cartao" aria-labelledby="titulo-etapa">
            <h2 id="titulo-etapa">Etapa</h2>
            <MudarEtapa acao={mudarEtapa.bind(null, id)} etapaAtual={etapa} />
          </section>

          <section className="cartao" aria-labelledby="titulo-anotar">
            <h2 id="titulo-anotar">Anotar</h2>
            <Formulario acao={anotar.bind(null, id)} botao="Guardar anotação" limparAoConcluir>
              <Campo rotulo="O que aconteceu" dica="Uma ligação, uma visita. Conta como conversa.">
                <textarea name="texto" rows={3} maxLength={2000} />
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
