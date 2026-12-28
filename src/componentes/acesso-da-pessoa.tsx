import Link from "next/link";
import type { RetornoPessoa } from "@/app/(sistema)/pessoas/acoes";
import { BotaoDeAcao } from "./botao-de-acao";
import type { Retorno } from "./formulario";
import { NovaSenha } from "./formulario-de-acesso";

export type AcoesDoAcesso = {
  senha: (anterior: RetornoPessoa, dados: FormData) => Promise<RetornoPessoa>;
  desativar: () => Promise<Retorno>;
  reativar: () => Promise<Retorno>;
};

/** RN-03 e RN-35: a senha e o acesso de alguém do time. */
export function AcessoDaPessoa({ nome, ativo, souEu, demonstracao, acoes }: { nome: string; ativo: boolean; souEu: boolean; demonstracao: boolean; acoes: AcoesDoAcesso }) {
  if (souEu)
    return (
      <p className="suave">
        Este é você. A senha se troca em <Link href="/perfil">Meu perfil</Link>.
      </p>
    );
  if (demonstracao) return <p className="suave">Acesso de demonstração: fica sempre ativo e com a mesma senha.</p>;
  if (!ativo) return <BotaoDeAcao acao={acoes.reativar} rotulo="Reativar" />;
  return (
    <div className="acesso-da-pessoa">
      <NovaSenha acao={acoes.senha} />
      <BotaoDeAcao
        acao={acoes.desativar}
        rotulo="Desativar"
        classe="perigo"
        confirmar={`Desativar ${nome}? O acesso é cortado na hora. Os clientes continuam no sistema para você passar a outra pessoa.`}
      />
    </div>
  );
}
