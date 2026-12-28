"use client";

import { ChevronsUpDown, CircleHelp, LogOut, Moon, Sun, UserRound } from "lucide-react";
import { startTransition, useSyncExternalStore } from "react";
import { abrirAjuda } from "./ajuda";
import { Avatar } from "./base";
import { ICONES, type ItemDoMenu } from "./menu";
import { MenuDeAcoes } from "./menu-de-acoes";
import { estaEscuro, mudarTema, observarTema } from "./tema";

type Pessoa = { nome: string; foto: string | null; papel: string; sair: () => Promise<void> };

/** Quem entrou, com o que é da conta: perfil, tema, ajuda e sair. */
export function Conta({ nome, foto, papel, sair, compacta = false, telas = [] }: Pessoa & { compacta?: boolean; telas?: ItemDoMenu[] }) {
  const escuro = useSyncExternalStore(observarTema, estaEscuro, () => false);
  return (
    <MenuDeAcoes
      rotulo={`Sua conta: ${nome}, ${papel}`}
      classe={compacta ? "abrir-conta" : "cartao-da-conta"}
      gatilho={
        compacta ? (
          <Avatar nome={nome} foto={foto} />
        ) : (
          <>
            <Avatar nome={nome} foto={foto} />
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
        ...telas.map((t) => {
          const Icone = ICONES[t.icone];
          return { nome: t.rotulo, icone: <Icone className="icone" aria-hidden />, href: t.href };
        }),
        { nome: escuro ? "Usar o tema claro" : "Usar o tema escuro", icone: escuro ? <Sun className="icone" aria-hidden /> : <Moon className="icone" aria-hidden />, aoTocar: () => mudarTema(escuro ? "claro" : "escuro") },
        { nome: "Ajuda", icone: <CircleHelp className="icone" aria-hidden />, aoTocar: abrirAjuda },
        { nome: "Sair", icone: <LogOut className="icone" aria-hidden />, aoTocar: () => startTransition(sair) },
      ]}
    />
  );
}
