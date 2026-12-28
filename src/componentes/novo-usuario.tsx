"use client";

import { UserRoundPlus } from "lucide-react";
import type { ComponentProps } from "react";
import { abrirFolha, Folha } from "./folha";
import { CriarPessoa } from "./formulario-de-acesso";

export function NovoUsuario({ acao }: ComponentProps<typeof CriarPessoa>) {
  return (
    <>
      <button type="button" className="botao" onClick={() => abrirFolha("novo-usuario")}>
        <UserRoundPlus className="icone" aria-hidden />
        Novo usuário
      </button>
      <Folha id="novo-usuario" titulo="Novo usuário">
        <p className="suave">Entra como consultor e vê só os próprios clientes.</p>
        <CriarPessoa acao={acao} />
      </Folha>
    </>
  );
}
