import { carregarHistorico } from "@/banco/pergunta";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import Link from "next/link";
import { Cabecalho } from "@/componentes/base";
import { ChatDoProsa } from "@/componentes/chat-do-prosa";
import { ajuda } from "@/motor/pergunta";
import { mandarPrintAoProsa, perguntarAoProsa } from "./acoes";
import { SUGESTOES_DO_PROSA } from "./sugestoes";

export const metadata = { title: "Pergunte ao Prosa · Prosa" };

/** Contar ao Prosa pode virar leitura da IA, que leva até um minuto. */
export const maxDuration = 60;


/** RN-38: o chat interno. Números vêm do banco; a IA só entende a pergunta quando a regra não basta. */
export default async function Pergunte() {
  const perfil = await exigirPerfil();
  const historico = await carregarHistorico(await bancoDoUsuario(), perfil.id);
  return (
    <div className="pagina estreita">
      <Cabecalho
        titulo="Pergunte ao Prosa"
        apoio={
          perfil.papel === "gestor"
            ? "Pergunte sobre vendas, leads, perdas e metas do time. Os números vêm do banco, nunca da IA."
            : "Pergunte sobre a sua carteira, conte o que aconteceu com um cliente, cadastre um cliente novo ou mande o print da conversa do WhatsApp."
        }
      />
      <ChatDoProsa
        acao={perguntarAoProsa}
        acaoPrint={perfil.papel === "consultor" ? mandarPrintAoProsa : undefined}
        boasVindas={ajuda(perfil.papel).texto}
        sugestoes={[...SUGESTOES_DO_PROSA[perfil.papel]]}
        historico={historico}
      />
      {perfil.papel === "gestor" && (
        <p className="suave">
          <Link href="/pergunte/auditoria">Ver o que o time perguntou ao Prosa</Link> (auditoria).
        </p>
      )}
    </div>
  );
}
