"use client";

import { startTransition, type ReactNode, useActionState, useEffect, useId, useRef, useState } from "react";
import type { RetornoPessoa } from "@/app/(sistema)/pessoas/acoes";
import { MINIMO_DA_SENHA } from "@/motor/pessoa";
import { BotaoEnviar } from "./base";
import { CampoSenha, EntradaComMascara } from "./entradas";
import { apontarCampo, Campo } from "./formulario";
import { SenhaProvisoria } from "./senha-provisoria";

type AcaoDeAcesso = (anterior: RetornoPessoa, dados: FormData) => Promise<RetornoPessoa>;

/** RN-35: escolhe ou gera a senha, e mostra uma vez só para o gestor passar à pessoa. */
function FormularioDeAcesso(props: { acao: AcaoDeAcesso; botao: string; children?: ReactNode }) {
  // Fechou a folha, a senha some: a chave nova remonta o formulário e zera o retorno da ação.
  const [vez, setVez] = useState(0);
  return <Formulario key={vez} {...props} aoFecharFolha={() => setVez((v) => v + 1)} />;
}

function Formulario({ acao, botao, children, aoFecharFolha }: { acao: AcaoDeAcesso; botao: string; children?: ReactNode; aoFecharFolha: () => void }) {
  const [retorno, enviar, enviando] = useActionState(acao, null);
  const form = useRef<HTMLFormElement>(null);
  const idDoRecado = useId();

  useEffect(() => {
    if (retorno?.senha) form.current?.reset();
    if (retorno?.campo) apontarCampo(form.current, retorno.campo, idDoRecado);
  }, [retorno, idDoRecado]);

  // O "close" do dialog vale para o X, o Esc e o toque fora. Fora de uma folha não há o que ouvir.
  useEffect(() => {
    const folha = form.current?.closest("dialog");
    if (!folha) return;
    folha.addEventListener("close", aoFecharFolha);
    return () => folha.removeEventListener("close", aoFecharFolha);
  }, [aoFecharFolha]);

  return (
    <form
      ref={form}
      className="formulario"
      onInput={(e) => (e.target as HTMLElement).removeAttribute("aria-invalid")}
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => enviar(dados));
      }}
    >
      {children}
      <CampoSenha
        rotulo="Senha nova"
        name="senha"
        autoComplete="new-password"
        minLength={MINIMO_DA_SENHA}
        maxLength={72}
        dica={`Em branco, o Prosa cria uma. Se escrever, pelo menos ${MINIMO_DA_SENHA} caracteres.`}
      />
      {retorno?.erro && (
        <p className="recado erro" role="alert" id={idDoRecado}>
          {retorno.erro}
        </p>
      )}
      {retorno?.senha && retorno.email && <SenhaProvisoria recado={retorno.ok} email={retorno.email} senha={retorno.senha} />}
      <div className="acoes">
        <BotaoEnviar enviando={enviando}>{botao}</BotaoEnviar>
      </div>
    </form>
  );
}

export function NovaSenha({ acao }: { acao: AcaoDeAcesso }) {
  return (
    <FormularioDeAcesso acao={acao} botao="Trocar senha">
      <p className="suave">A senha de agora para de funcionar assim que você trocar, e quem estiver dentro com ela precisa entrar de novo.</p>
    </FormularioDeAcesso>
  );
}

export function CriarPessoa({ acao }: { acao: AcaoDeAcesso }) {
  return (
    <FormularioDeAcesso acao={acao} botao="Criar acesso">
      <Campo rotulo="Nome">
        <input name="nome" required maxLength={80} autoComplete="off" />
      </Campo>
      <Campo rotulo="E-mail" dica="É o login. Nenhum e-mail é enviado.">
        <input name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={120} autoComplete="off" />
      </Campo>
      <Campo rotulo="WhatsApp" dica="Opcional, com DDD.">
        <EntradaComMascara mascara="telefone" name="whatsapp" placeholder="(11) 98765-4321" />
      </Campo>
    </FormularioDeAcesso>
  );
}
