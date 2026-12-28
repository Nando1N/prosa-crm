"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { RetornoPessoa } from "@/app/(sistema)/pessoas/acoes";
import { EntradaComMascara } from "./entradas";
import { Campo } from "./formulario";
import { BotaoEnviar } from "./base";
import { SenhaProvisoria } from "./senha-provisoria";

/** Cria o acesso e mostra a senha provisória uma vez só, para o gestor passar ao consultor. */
export function CriarPessoa({ acao }: { acao: (anterior: RetornoPessoa, dados: FormData) => Promise<RetornoPessoa> }) {
  const [retorno, enviar, enviando] = useActionState(acao, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (retorno?.senha) form.current?.reset();
    if (retorno?.campo && form.current) {
      const el = form.current.elements.namedItem(retorno.campo);
      if (el instanceof HTMLElement) el.focus();
    }
  }, [retorno]);

  return (
    <form
      ref={form}
      className="formulario"
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => enviar(dados));
      }}
    >
      <div className="grade-campos">
        <Campo rotulo="Nome">
          <input name="nome" required maxLength={80} autoComplete="off" aria-invalid={retorno?.campo === "nome" || undefined} />
        </Campo>
        <Campo rotulo="E-mail" dica="É o login. Nenhum e-mail é enviado.">
          <input name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={120} autoComplete="off" aria-invalid={retorno?.campo === "email" || undefined} />
        </Campo>
        <Campo rotulo="WhatsApp" dica="Opcional, com DDD.">
          <EntradaComMascara mascara="telefone" name="whatsapp" placeholder="(11) 98765-4321" aria-invalid={retorno?.campo === "whatsapp" || undefined} />
        </Campo>
      </div>
      {retorno?.erro && (
        <p className="recado erro" role="alert">
          {retorno.erro}
        </p>
      )}
      {retorno?.senha && retorno.email && <SenhaProvisoria recado={retorno.ok} email={retorno.email} senha={retorno.senha} />}
      <div className="acoes">
        <BotaoEnviar enviando={enviando}>Criar acesso</BotaoEnviar>
      </div>
    </form>
  );
}
