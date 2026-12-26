import { redirect } from "next/navigation";
import { perfilAtual } from "@/banco/sessao";
import { Campo, Formulario } from "@/componentes/formulario";
import { entrar } from "./acoes";

export const metadata = { title: "Entrar · Prosa" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  if (await perfilAtual()) redirect("/");
  const { desativado } = await searchParams;
  return (
    <main className="entrada">
      <section className="entrada-texto">
        <p className="marca">Prosa</p>
        <h1>O CRM que se preenche sozinho.</h1>
        <p>Cole a conversa do WhatsApp e o Prosa atualiza a ficha, o funil e o próximo passo. Você só confere.</p>
      </section>
      <section className="entrada-formulario cartao">
        <h2>Entrar</h2>
        {desativado && (
          <p className="recado erro" role="alert">
            Sua sessão terminou ou seu acesso foi desativado. Entre de novo.
          </p>
        )}
        <Formulario acao={entrar} botao="Entrar">
          <Campo rotulo="E-mail">
            <input name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="username" required autoFocus />
          </Campo>
          <Campo rotulo="Senha">
            <input name="senha" type="password" autoComplete="current-password" required />
          </Campo>
        </Formulario>
        <p className="suave">Esqueceu a senha? Peça ao gestor do seu time.</p>
      </section>
    </main>
  );
}
