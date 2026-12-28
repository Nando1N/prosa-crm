"use client";

import { ChevronsUpDown, CircleHelp, LogOut, Moon, Sun, UserRound } from "lucide-react";
import { startTransition, useSyncExternalStore } from "react";
import { abrirAjuda } from "./ajuda";
import { Avatar } from "./base";
import { MenuDeAcoes } from "./menu-de-acoes";
import { estaEscuro, mudarTema, observarTema } from "./tema";

type Pessoa = { nome: string; papel: string; sair: () => Promise<void> };

/** Quem entrou, com o que é da conta: perfil, tema, ajuda e sair. */
export function Conta({ nome, papel, sair, compacta = false }: Pessoa & { compacta?: boolean }) {
  const escuro = useSyncExternalStore(observarTema, estaEscuro, () => false);
  return (
    <MenuDeAcoes
      rotulo={`Sua conta: ${nome}, ${papel}`}
      classe={compacta ? "abrir-conta" : "cartao-da-conta"}
      gatilho={
        compacta ? (
          <Avatar nome={nome} />
        ) : (
          <>
            <Avatar nome={nome} />
            <span className="quem-nome">
              {nome}
              <small>{papel}</small>
            </span>
            <ChevronsUpDown className="icone" aria-hidden />
          </>
        )
      }
      acoes={[
        { nome: "Meu perfil", icone: <UserRound className="icone" aria-hidden />, href: "/perfil" },
        { nome: escuro ? "Usar o tema claro" : "Usar o tema escuro", icone: escuro ? <Sun className="icone" aria-hidden /> : <Moon className="icone" aria-hidden />, aoTocar: () => mudarTema(escuro ? "claro" : "escuro") },
        { nome: "Ajuda", icone: <CircleHelp className="icone" aria-hidden />, aoTocar: abrirAjuda },
        { nome: "Sair", icone: <LogOut className="icone" aria-hidden />, aoTocar: () => startTransition(sair) },
      ]}
    />
  );
}
