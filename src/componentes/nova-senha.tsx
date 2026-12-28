"use client";

import type { RetornoPessoa } from "@/app/(sistema)/pessoas/acoes";
import { BotaoDeAcao } from "./botao-de-acao";
import { SenhaProvisoria } from "./senha-provisoria";

/** Gera outra senha para quem esqueceu, e mostra uma vez. */
export function NovaSenha({ nome, acao }: { nome: string; acao: (anterior: RetornoPessoa) => Promise<RetornoPessoa> }) {
  return (
    <BotaoDeAcao
      acao={acao}
      rotulo="Gerar senha nova"
      confirmar={`Gerar outra senha para ${nome}? A senha de agora para de funcionar.`}
      mostrar={(r) => r.senha && r.email && <SenhaProvisoria recado={r.ok} email={r.email} senha={r.senha} />}
    />
  );
}
