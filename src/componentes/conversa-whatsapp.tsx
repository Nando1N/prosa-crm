import { Bot, Check, CheckCheck, CircleAlert } from "lucide-react";
import { AtualizarSozinho } from "./atualizar-sozinho";
import { BotaoDeAcao } from "./botao-de-acao";
import { Campo, Formulario, type Acao, type Retorno } from "./formulario";

export type MensagemDoWhatsapp = {
  id: string;
  lado: string | null;
  autor_nome: string;
  texto: string;
  enviada_em: string;
  envio: string | null;
  envio_erro: string | null;
  automatica: boolean;
};

const hora = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function Situacao({ m }: { m: MensagemDoWhatsapp }) {
  if (m.lado !== "consultor") return null;
  if (m.envio === "falhou") return <CircleAlert aria-label="Não entregue" size={14} />;
  if (m.envio === "lida") return <CheckCheck aria-label="Lida" size={14} className="lida" />;
  if (m.envio === "entregue") return <CheckCheck aria-label="Entregue" size={14} />;
  return <Check aria-label="Enviada" size={14} />;
}

/** RN-26 e RN-27: a conversa do número oficial na ficha, com a resposta pelo Prosa. */
export function ConversaWhatsapp({
  mensagens,
  atendimento,
  motivo,
  janelaAte,
  janelaAberta,
  consultor,
  responder,
  ligarAssistente,
  assumir,
}: {
  mensagens: MensagemDoWhatsapp[];
  atendimento: string;
  motivo: string | null;
  janelaAte: string | null;
  /** Calculado pela página, que roda no servidor a cada pedido. */
  janelaAberta: boolean;
  consultor: string;
  responder: Acao;
  ligarAssistente: (anterior: Retorno) => Promise<Retorno>;
  assumir: (anterior: Retorno) => Promise<Retorno>;
}) {
  const aberta = janelaAberta && !!janelaAte;
  const comAssistente = atendimento === "assistente";
  return (
    <div className="whatsapp">
      <AtualizarSozinho />
      <div className={`whatsapp-atendimento ${comAssistente ? "com-assistente" : ""}`}>
        <Bot size={18} aria-hidden />
        <p>
          {comAssistente ? (
            <>
              <strong>O assistente atende o começo.</strong> Ele pergunta o que falta para cotar e passa para {consultor}. Nunca manda preço.
            </>
          ) : (
            <>
              <strong>{consultor} atende.</strong> {motivo ? `${motivo} ` : ""}O assistente está calado neste cliente.
            </>
          )}
        </p>
        {comAssistente ? <BotaoDeAcao acao={assumir} rotulo="Assumir a conversa" /> : <BotaoDeAcao acao={ligarAssistente} rotulo="Ligar o assistente" />}
      </div>

      <ol className="whatsapp-mensagens" tabIndex={0} aria-label="Mensagens do WhatsApp">
        {mensagens.length === 0 && <li className="suave">Nenhuma mensagem ainda.</li>}
        {mensagens.map((m) => (
          <li key={m.id} className={`balao ${m.lado === "consultor" ? "do-prosa" : "do-cliente"} ${m.envio === "falhou" ? "nao-entregue" : ""}`}>
            <span className="balao-autor">
              {m.automatica && <Bot size={13} aria-hidden />} {m.lado === "consultor" ? m.autor_nome : "Cliente"}
            </span>
            <span className="balao-texto">{m.texto}</span>
            <span className="balao-rodape">
              {hora(m.enviada_em)} <Situacao m={m} />
            </span>
            {m.envio === "falhou" && m.envio_erro && <small className="balao-erro">{m.envio_erro}</small>}
          </li>
        ))}
      </ol>

      {aberta ? (
        <Formulario acao={responder} botao="Responder pelo Prosa" limparAoConcluir>
          <Campo rotulo="Sua resposta" dica={`Sai pelo número oficial. Dá para responder até ${hora(janelaAte!)}.`}>
            <textarea name="texto" rows={2} maxLength={4000} required />
          </Campo>
        </Formulario>
      ) : (
        <p className="suave">Passaram 24 horas desde a última mensagem do cliente. Use o botão do WhatsApp no topo para chamar pelo seu celular.</p>
      )}
    </div>
  );
}
