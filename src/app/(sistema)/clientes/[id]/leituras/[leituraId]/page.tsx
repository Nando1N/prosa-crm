import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Json } from "@/banco/tipos";
import { BotaoDeAcao } from "@/componentes/botao-de-acao";
import { ROTULO_CAMPO } from "@/componentes/linha-do-tempo";
import { valorLegivel } from "@/componentes/valor-legivel";
import { confirmarMudanca, desfazerMudanca, recusarMudanca } from "../../../leitura-acoes";

export const metadata = { title: "Leitura da conversa · Prosa" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Mudanca = { id: string; campo: string; valor_anterior: Json; valor_novo: Json; trecho: string; situacao: string; motivo: string };

function De({ m }: { m: Mudanca }) {
  return (
    <>
      <strong>{ROTULO_CAMPO[m.campo] ?? m.campo}:</strong> {m.valor_anterior !== null && <s className="suave">{valorLegivel(m.campo, m.valor_anterior)}</s>}{" "}
      {m.valor_anterior !== null && "→ "}
      {valorLegivel(m.campo, m.valor_novo)}
      {m.trecho && (
        <blockquote className="prova">
          <span className="suave">Na conversa: </span>“{m.trecho}”
        </blockquote>
      )}
    </>
  );
}

/** O que a IA entendeu da conversa e o que fez com a ficha (RN-14 a RN-16). */
export default async function LeituraDaConversa({ params }: PageProps<"/clientes/[id]/leituras/[leituraId]">) {
  await exigirPerfil();
  const { id, leituraId } = await params;
  if (!UUID.test(id) || !UUID.test(leituraId)) notFound();

  const banco = await bancoDoUsuario();
  const { data: leitura } = await banco
    .from("leituras")
    .select("id, modelo, resumo, mensagem_sugerida, duvidas, erro, criada_em, cliente:clientes(id, nome), mudancas(id, campo, valor_anterior, valor_novo, trecho, situacao, motivo, criada_em)")
    .eq("id", leituraId)
    .eq("cliente_id", id)
    .maybeSingle();
  if (!leitura || !leitura.cliente) notFound();

  const mudancas = [...leitura.mudancas].sort((a, b) => a.criada_em.localeCompare(b.criada_em));
  const grupo = (s: string[]) => mudancas.filter((m) => s.includes(m.situacao));
  const aplicadas = grupo(["aplicada"]);
  const pendentes = grupo(["pendente"]);
  const decididas = grupo(["recusada", "desfeita"]);
  const descartadas = grupo(["descartada"]);
  const voltar = `/clientes/${id}`;

  return (
    <div className="pagina estreita">
      <header className="cabecalho">
        <div>
          <Link href={voltar} className="voltar">
            ← {leitura.cliente.nome}
          </Link>
          <h1>O que a conversa disse</h1>
          {leitura.modelo === "exemplo" && <p className="suave">Leitura de exemplo, criada com os dados de demonstração.</p>}
        </div>
      </header>

      {leitura.erro ? (
        <section className="cartao alerta">
          <h2>A IA não conseguiu ler</h2>
          <p>{leitura.erro}</p>
          <p className="suave">A conversa ficou salva no histórico como Não lida, com o botão Ler de novo.</p>
        </section>
      ) : (
        <>
          <section className="cartao destaque" aria-labelledby="titulo-resumo">
            <h2 id="titulo-resumo">Resumo</h2>
            <p>{leitura.resumo || "Sem resumo."}</p>
            {leitura.mensagem_sugerida && (
              <div className="mensagem-pronta">
                <strong>Mensagem pronta</strong>
                <p>{leitura.mensagem_sugerida}</p>
                <small className="suave">Ela aparece na ficha, no botão Chamar no WhatsApp.</small>
              </div>
            )}
          </section>

          {pendentes.length > 0 && (
            <section className="cartao alerta" aria-labelledby="titulo-pendentes">
              <h2 id="titulo-pendentes">Esperando sua confirmação</h2>
              <ul className="lista-mudancas">
                {pendentes.map((m) => (
                  <li key={m.id}>
                    <p className="motivo-mudanca">{m.motivo}</p>
                    <De m={m} />
                    <div className="linha-de-botoes">
                      <BotaoDeAcao acao={confirmarMudanca.bind(null, m.id)} rotulo="Confirmar" classe="" />
                      <BotaoDeAcao acao={recusarMudanca.bind(null, m.id)} rotulo="Recusar" />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="cartao" aria-labelledby="titulo-aplicadas">
            <h2 id="titulo-aplicadas">Já entrou na ficha</h2>
            {aplicadas.length === 0 ? (
              <p className="suave">Nada mudou sozinho nesta leitura.</p>
            ) : (
              <ul className="lista-mudancas">
                {aplicadas.map((m) => (
                  <li key={m.id}>
                    <De m={m} />
                    {m.campo !== "etapa" && m.campo !== "motivo_perda" && (
                      <div className="linha-de-botoes">
                        <BotaoDeAcao acao={desfazerMudanca.bind(null, m.id)} rotulo="Desfazer" />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {leitura.duvidas.length > 0 && (
            <section className="cartao" aria-labelledby="titulo-duvidas">
              <h2 id="titulo-duvidas">Vale perguntar ao cliente</h2>
              <ul className="lista-simples">
                {leitura.duvidas.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          )}

          {(decididas.length > 0 || descartadas.length > 0) && (
            <details className="cartao">
              <summary>
                <h2>Recusadas, desfeitas e descartadas ({decididas.length + descartadas.length})</h2>
              </summary>
              <ul className="lista-mudancas">
                {[...decididas, ...descartadas].map((m) => (
                  <li key={m.id}>
                    <p className="motivo-mudanca">
                      {m.situacao === "recusada" ? "Recusada por você" : m.situacao === "desfeita" ? "Desfeita por você" : m.motivo}
                    </p>
                    <De m={m} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p>
        <Link href={voltar} className="botao">
          Voltar para a ficha
        </Link>
      </p>
    </div>
  );
}
