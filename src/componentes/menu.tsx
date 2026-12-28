"use client";

import { BarChart3, CircleHelp, Columns3, Home, MessageSquarePlus, Plus, Settings, Sparkles, UserPlus, Users, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { noSelo } from "@/motor/avisos";
import { abrirAjuda } from "./ajuda";
import { BotaoDeBusca } from "./busca-rapida";
import { BordaDoMenu, BotoesDoMenu } from "./controles-do-menu";
import { abrirFolha, Folha } from "./folha";
import { Logo } from "./marca";

export const ICONES = { hoje: Home, clientes: Users, funil: Columns3, time: BarChart3, pessoas: UsersRound, conversa: MessageSquarePlus, ajustes: Settings, pergunte: Sparkles } as const;

/** `naConta`: no celular a barra tem cinco lugares, e o que não cabe fica no menu da conta. */
export type ItemDoMenu = { href: string; rotulo: string; icone: keyof typeof ICONES; contador?: { total: number; diz: string }; naConta?: boolean };

function Item({ item, caminho }: { item: ItemDoMenu; caminho: string }) {
  const Icone = ICONES[item.icone];
  const atual = item.href === "/" ? caminho === "/" : caminho.startsWith(item.href);
  return (
    <li data-na-conta={item.naConta || undefined}>
      <Link href={item.href} data-dica={item.rotulo} aria-current={atual ? "page" : undefined}>
        <Icone className="icone" aria-hidden />
        <span className="rotulo">{item.rotulo}</span>
        {!!item.contador?.total && (
          <span className="selo">
            <span aria-hidden>{noSelo(item.contador.total)}</span>
            <span className="so-leitor">
              : {item.contador.total} {item.contador.diz}
            </span>
          </span>
        )}
      </Link>
    </li>
  );
}

/** O botão + e a folha com os jeitos de alimentar o Prosa. */
function BotaoMais() {
  return (
    <>
      <button type="button" className="botao-mais" aria-haspopup="dialog" aria-label="Novo: trazer conversa ou cliente" onClick={() => abrirFolha("novo")}>
        <Plus className="icone" aria-hidden />
        <span className="botao-mais-rotulo">Novo</span>
      </button>
      <Folha id="novo" titulo="O que aconteceu?">
        <ul className="opcoes-mais">
          <li>
            <Link className="opcao-mais" href="/conversa">
              <MessageSquarePlus className="icone" aria-hidden />
              <strong>Trazer conversa</strong>
              <small>Cole ou importe do WhatsApp. O Prosa acha o cliente.</small>
            </Link>
          </li>
          <li>
            <Link className="opcao-mais" href="/clientes/novo">
              <UserPlus className="icone" aria-hidden />
              <strong>Cliente novo</strong>
              <small>Cadastrar à mão, em poucos campos.</small>
            </Link>
          </li>
        </ul>
      </Folha>
    </>
  );
}

/**
 * Navegação do perfil: barra embaixo no celular (com o + no meio) e menu lateral no
 * computador. A página atual fica marcada para leitor de tela e para quem vê.
 */
export function Navegacao({ itens, comMais, sino, conta }: { itens: ItemDoMenu[]; comMais: boolean; sino: ReactNode; conta: ReactNode }) {
  const caminho = usePathname();
  const meio = Math.ceil(itens.filter((i) => !i.naConta).length / 2);
  return (
    <nav aria-label="Principal" className="navegacao">
      <div className="navegacao-topo">
        <Link href="/" className="marca navegacao-marca" aria-label="prosa., ir para o início">
          <Logo altura={38} />
        </Link>
        <BotoesDoMenu />
      </div>
      <BotaoDeBusca comAtalho />
      <ul>
        {itens.slice(0, meio).map((item) => (
          <Item key={item.href} item={item} caminho={caminho} />
        ))}
        {comMais && (
          <li className="mais">
            <BotaoMais />
          </li>
        )}
        {itens.slice(meio).map((item) => (
          <Item key={item.href} item={item} caminho={caminho} />
        ))}
      </ul>
      <div className="navegacao-rodape">
        {sino}
        <button type="button" className="abrir-ajuda" data-dica="Ajuda" onClick={abrirAjuda} aria-haspopup="dialog">
          <CircleHelp className="icone" aria-hidden />
          <span className="rotulo">Ajuda</span>
        </button>
        {conta}
      </div>
      <BordaDoMenu />
    </nav>
  );
}
