import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { falasDoChat, listarChats } from "@/banco/chats";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { ConversaAberta } from "@/componentes/conversa-aberta";
import { ListaDeChats } from "@/componentes/lista-de-chats";
import { TituloDoChat } from "@/componentes/titulo-do-chat";
import { agruparChats } from "@/motor/chat";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { ajuda } from "@/motor/pergunta";
import { apagarChat, mandarPrintAoProsa, perguntarAoProsa, renomearChat } from "./acoes";
import { SUGESTOES_DO_PROSA } from "./sugestoes";

export const metadata = { title: "Pergunte ao Prosa · Prosa" };

/** Contar ao Prosa pode virar leitura da IA, que leva até um minuto. */
export const maxDuration = 60;

/**
 * RN-38 e RN-42: o chat interno, uma conversa por assunto. Números vêm do banco;
 * a IA só entende a pergunta quando a regra não basta.
 */
export default async function Pergunte({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const perfil = await exigirPerfil();
  const { c } = await searchParams;
  const banco = await bancoDoUsuario();
  const chats = await listarChats(banco);
  const atual = c ? chats.find((x) => x.id === c) : undefined;
  // Endereço de conversa apagada, ou de outra pessoa: volta para a conversa nova.
  if (c && !atual) redirect("/pergunte");
  const historico = atual ? await falasDoChat(banco, atual.id) : [];
  const gestor = perfil.papel === "gestor";

  return (
    <div className="pagina">
      <Cabecalho titulo="Pergunte ao Prosa" apoio="Seu assistente no CRM. Os números vêm do banco, nunca da IA." />
      <div className="prosa-inteiro">
        <ListaDeChats
          grupos={agruparChats(chats, hojeEmSaoPaulo()).map((g) => ({ grupo: g.grupo, chats: g.chats.map(({ id, titulo }) => ({ id, titulo })) }))}
          atual={atual?.id ?? null}
          rodape={
            gestor && (
              <Link href="/pergunte/auditoria" className="conversas-auditoria">
                <ShieldCheck className="icone" aria-hidden /> O que o time perguntou
              </Link>
            )
          }
        />
        <div className="prosa-conversa">
          {atual && <TituloDoChat key={`titulo-${atual.id}`} titulo={atual.titulo} renomear={renomearChat.bind(null, atual.id)} apagar={apagarChat.bind(null, atual.id)} />}
          <ConversaAberta
            acao={perguntarAoProsa}
            acaoPrint={gestor ? undefined : mandarPrintAoProsa}
            boasVindas={ajuda(perfil.papel).texto}
            sugestoes={[...SUGESTOES_DO_PROSA[perfil.papel]]}
            historico={historico}
            chatId={atual?.id ?? null}
            saudacao={{
              titulo: `Olá, ${perfil.nome.split(" ")[0]}. No que posso ajudar?`,
              apoio: gestor
                ? "Pergunte sobre vendas, leads, perdas e metas do time."
                : "Pergunte sobre a sua carteira, conte o que aconteceu com um cliente, cadastre um cliente novo ou mande o print da conversa.",
            }}
          />
        </div>
      </div>
    </div>
  );
}
