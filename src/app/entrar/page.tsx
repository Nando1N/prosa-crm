import { redirect } from "next/navigation";
import { perfilAtual } from "@/banco/sessao";
import { CampoSenha } from "@/componentes/entradas";
import { Campo, Formulario } from "@/componentes/formulario";
import { EntradaViva } from "@/componentes/entrada-viva";
import { entrar } from "./acoes";

export const metadata = { title: "Entrar · Prosa" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  if (await perfilAtual()) redirect("/");
  const { desativado } = await searchParams;
  return (
    <EntradaViva>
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
    </EntradaViva>
  );
}
