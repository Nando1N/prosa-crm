import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { ChatDoProsa } from "@/componentes/chat-do-prosa";
import { ajuda } from "@/motor/pergunta";
import { perguntarAoProsa } from "./acoes";

export const metadata = { title: "Pergunte ao Prosa · Prosa" };

/** Contar ao Prosa pode virar leitura da IA, que leva até um minuto. */
export const maxDuration = 60;

const SUGESTOES = {
  gestor: ["Quem vendeu mais este mês?", "Quantas vendas tivemos na semana?", "Quentes perdidos este mês", "Leads frios perdidos", "Quem está esfriando?", "Como está a meta?"],
  consultor: ["Meus atrasados", "Quem está esfriando?", "Como está minha meta?", "Quantas vendas fiz este mês?"],
} as const;

/** RN-38: o chat interno. Números vêm do banco; a IA só entende a pergunta quando a regra não basta. */
export default async function Pergunte() {
  const perfil = await exigirPerfil();
  return (
    <div className="pagina estreita">
      <Cabecalho
        titulo="Pergunte ao Prosa"
        apoio={
          perfil.papel === "gestor"
            ? "Pergunte sobre vendas, leads, perdas e metas do time. Os números vêm do banco, nunca da IA."
            : "Pergunte sobre a sua carteira, conte o que aconteceu com um cliente ou cadastre um cliente novo."
        }
      />
      <ChatDoProsa acao={perguntarAoProsa} boasVindas={ajuda(perfil.papel).texto} sugestoes={[...SUGESTOES[perfil.papel]]} />
    </div>
  );
}
