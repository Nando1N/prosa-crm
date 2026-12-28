import { redirect } from "next/navigation";
import { perfilAtual } from "@/banco/sessao";
import { CampoSenha } from "@/componentes/entradas";
import { Campo, Formulario } from "@/componentes/formulario";
import { Logo } from "@/componentes/marca";
import { entrar } from "./acoes";

export const metadata = { title: "Entrar · Prosa" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  if (await perfilAtual()) redirect("/");
  const { desativado } = await searchParams;
  return (
    <main className="entrada">
      <section className="entrada-texto">
        <Logo altura={52} animado />
        <div>
          <h1>Conversas que movem negócios.</h1>
          <p>O cliente fala no WhatsApp. O Prosa preenche a ficha, move o funil e diz o próximo passo. Você só confere.</p>
        </div>
        <figure className="entrada-exemplo">
          <figcaption>Exemplo com dados fictícios</figcaption>
          <blockquote>Quanto fica a proteção pra um Onix 2019? Me chama sexta de manhã.</blockquote>
          <dl>
            <div>
              <dt>Carro</dt>
              <dd>Onix 2019</dd>
            </div>
            <div>
              <dt>Interesse</dt>
              <dd>Cotação</dd>
            </div>
            <div>
              <dt>Próximo passo</dt>
              <dd>Chamar na sexta, de manhã</dd>
            </div>
          </dl>
        </figure>
      </section>
      <section className="entrada-formulario">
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
          <CampoSenha rotulo="Senha" name="senha" autoComplete="current-password" required />
        </Formulario>
        <p className="suave">Esqueceu a senha? Peça ao gestor do seu time.</p>
      </section>
    </main>
  );
}
