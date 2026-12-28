import { redirect } from "next/navigation";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { Cabecalho, Cartao } from "@/componentes/base";
import { TrazerConversa } from "@/componentes/nova-conversa";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { conversaDeExemplo } from "@/motor/exemplo";
import { trazerConversaDoMenu } from "../clientes/leitura-acoes";

export const metadata = { title: "Trazer conversa · Prosa" };

/** A leitura pela IA pode levar até um minuto. */
export const maxDuration = 60;

/**
 * Voltou do WhatsApp? Cola a conversa aqui, sem procurar a ficha antes.
 * O Prosa sugere de qual cliente ela é, ou cria o cliente com quem falou.
 */
export default async function Conversa() {
  const perfil = await exigirPerfil();
  if (perfil.papel !== "consultor") redirect("/clientes");
  const banco = await bancoDoUsuario();
  const [clientes, uso] = await Promise.all([
    banco.from("clientes").select("id, nome, telefone").eq("consultor_id", perfil.id).order("nome").limit(1000),
    banco.from("uso_ia").select("leituras").eq("perfil_id", perfil.id).eq("dia", hojeEmSaoPaulo()).maybeSingle(),
  ]);
  if (clientes.error) throw new Error("Não foi possível carregar seus clientes.");

  const limite = Number(process.env.IA_LIMITE_DIARIO ?? 15);
  const restantes = Math.max(limite - (uso.data?.leituras ?? 0), 0);
  const textoRestantes = !process.env.GEMINI_API_KEY
    ? "A leitura automática está desligada neste ambiente. A conversa fica salva como Não lida."
    : `Você ainda tem ${restantes} de ${limite} leituras da IA hoje. Só as mensagens novas contam.`;

  return (
    <div className="pagina">
      <Cabecalho titulo="Trazer conversa" apoio="Voltou do WhatsApp? Cole ou importe a conversa. O Prosa acha o cliente e a IA atualiza a ficha." />
      <div className="com-lado">
      <section className="cartao">
        <TrazerConversa
          acao={trazerConversaDoMenu}
          nomeDoConsultor={perfil.nome}
          exemplo={conversaDeExemplo("Sofia Andrade", perfil.nome)}
          restantes={textoRestantes}
          clientes={clientes.data ?? []}
        />
      </section>
        <Cartao titulo="Como tirar do WhatsApp">
          <ol className="passo-a-passo">
            <li>Abra a conversa e toque em ⋮, ou no nome no iPhone.</li>
            <li>
              Escolha <strong>Exportar conversa</strong>, com ou sem mídia.
            </li>
            <li>Salve o arquivo e escolha aqui. Copiar e colar as mensagens também vale.</li>
          </ol>
          <p className="suave">Fotos e áudios do arquivo não saem do seu aparelho.</p>
        </Cartao>
      </div>
    </div>
  );
}
