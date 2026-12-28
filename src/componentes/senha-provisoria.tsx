"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** A senha nova aparece uma vez só. O gestor copia o acesso inteiro e manda para a pessoa. */
export function SenhaProvisoria({ recado, email, senha }: { recado?: string; email: string; senha: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`Acesso ao Prosa\n${location.origin}/entrar\nE-mail: ${email}\nSenha provisória: ${senha}`);
      setCopiado(true);
    } catch {
      setCopiado(false); // sem permissão para copiar: o texto continua na tela
    }
  };
  return (
    <div className="recado ok senha-provisoria" role="status">
      <strong>{recado}</strong>
      <dl>
        <dt>E-mail</dt>
        <dd>{email}</dd>
        <dt>Senha provisória</dt>
        <dd>
          <code>{senha}</code>
        </dd>
      </dl>
      <button type="button" className="botao claro pequeno" onClick={copiar}>
        {copiado ? <Check className="icone" aria-hidden /> : <Copy className="icone" aria-hidden />}
        {copiado ? "Copiado" : "Copiar acesso"}
      </button>
      <small>Copie agora: a senha não aparece de novo.</small>
    </div>
  );
}
