import Link from "next/link";
import { Logo } from "@/componentes/marca";

export const metadata = { title: "Política de privacidade · Prosa" };

/** Pública: a Meta pede esta página para o app do WhatsApp. Diz só o que o Prosa faz de verdade. */
export default function Privacidade() {
  return (
    <main id="conteudo" className="pagina texto-legal">
      <p className="marca">
        <Logo altura={40} />
      </p>
      <h1>Política de privacidade</h1>
      <p className="suave">Atualizada em 28 de dezembro de 2026, às 19h.</p>

      <h2>O que é o Prosa</h2>
      <p>
        O Prosa é um CRM para consultores de proteção veicular, feito como projeto de demonstração. Ele organiza clientes e conversas e usa inteligência
        artificial para preencher a ficha de cada cliente.
      </p>

      <h2>Que dados o Prosa guarda</h2>
      <ul>
        <li>Dos consultores e gestores: nome, e-mail de acesso e papel.</li>
        <li>
          Dos clientes: nome, telefone, cidade, veículo, etapa da negociação e as mensagens trocadas com o consultor, quando chegam pelo número oficial do
          WhatsApp do Prosa ou quando o consultor cola ou importa uma conversa.
        </li>
        <li>
          Áudios são transcritos e só o texto fica guardado. O arquivo de áudio não é armazenado. Fotos enviadas pelo WhatsApp não são guardadas.
        </li>
      </ul>

      <h2>Para que os dados são usados</h2>
      <p>
        Só para o consultor acompanhar o atendimento: a ficha, o próximo passo e a mensagem sugerida. Os dados não são vendidos, não são usados para
        publicidade e não são compartilhados com terceiros, exceto os serviços que fazem o Prosa funcionar:
      </p>
      <ul>
        <li>Supabase, que guarda o banco de dados (região de São Paulo).</li>
        <li>Vercel, que hospeda o site.</li>
        <li>Google Gemini, que lê o texto das conversas e transcreve áudios para preencher a ficha.</li>
        <li>Meta (WhatsApp Cloud API), que entrega as mensagens do número oficial.</li>
      </ul>

      <h2>Quem vê os dados</h2>
      <p>Cada consultor vê só os próprios clientes. O gestor vê os clientes de todo o time. O acesso é controlado no banco de dados.</p>

      <h2>Por quanto tempo</h2>
      <ul>
        <li>Quem escreve para o número do Prosa e não vira cliente (outro assunto, spam, quem pediu para sair) tem o contato apagado depois de 30 dias sem mensagem.</li>
        <li>O registro técnico dos avisos do WhatsApp guarda só códigos e horários, sem telefone, nome ou texto, e é apagado em 7 dias.</li>
        <li>Os clientes ficam enquanto a negociação existir, ou até a pessoa pedir para apagar.</li>
      </ul>

      <h2>Como pedir para apagar</h2>
      <p>
        Escreva <strong>apagar meus dados</strong> para o número do Prosa no WhatsApp. O cadastro, as conversas, as leituras e o histórico são apagados na hora,
        e você recebe a confirmação ali mesmo. Para só parar de receber mensagens, escreva <strong>SAIR</strong>; se escrever de novo depois, a conversa volta.
      </p>

      <p>
        <Link href="/entrar">Voltar para o Prosa</Link>
      </p>
    </main>
  );
}
