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
      <p className="suave">Atualizada em 28 de dezembro de 2026.</p>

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

      <h2>Como pedir para apagar</h2>
      <p>
        Quem mandou mensagem para o número do Prosa pode pedir a exclusão dos seus dados pelo repositório do projeto em{" "}
        <a href="https://github.com/Nando1N/prosa-crm/issues">github.com/Nando1N/prosa-crm</a>. O cliente e todas as suas conversas são apagados.
      </p>

      <p>
        <Link href="/entrar">Voltar para o Prosa</Link>
      </p>
    </main>
  );
}
