"use client";

import { BarChart3, Columns3, Home, LogOut, MessageSquarePlus, Plus, Settings, UserPlus, Users, UsersRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Avatar } from "./base";
import { BotaoDeBusca } from "./busca-rapida";
import { Logo } from "./marca";

const ICONES = { hoje: Home, clientes: Users, funil: Columns3, time: BarChart3, pessoas: UsersRound, conversa: MessageSquarePlus, ajustes: Settings } as const;

export type ItemDoMenu = { href: string; rotulo: string; icone: keyof typeof ICONES };

function Item({ item, caminho }: { item: ItemDoMenu; caminho: string }) {
  const Icone = ICONES[item.icone];
  const atual = item.href === "/" ? caminho === "/" : caminho.startsWith(item.href);
  return (
    <li>
      <Link href={item.href} aria-current={atual ? "page" : undefined}>
        <Icone className="icone" aria-hidden />
        {item.rotulo}
      </Link>
    </li>
  );
}

/** O botão + e a folha com os jeitos de alimentar o Prosa. */
function BotaoMais() {
  const folha = useRef<HTMLDialogElement>(null);
  const fechar = () => folha.current?.close();
  return (
    <>
      <button type="button" className="botao-mais" aria-haspopup="dialog" aria-label="Novo: trazer conversa ou cliente" onClick={() => folha.current?.showModal()}>
        <Plus className="icone" aria-hidden />
        <span className="botao-mais-rotulo">Novo</span>
      </button>
      <dialog
        ref={folha}
        className="folha"
        aria-labelledby="titulo-folha"
        onClick={(e) => {
          // Toque fora do conteúdo fecha.
          if (e.target === e.currentTarget) fechar();
        }}
      >
        <div className="folha-conteudo">
          <div className="folha-topo">
            <h2 id="titulo-folha">O que aconteceu?</h2>
            <button type="button" className="botao-fechar" onClick={fechar} aria-label="Fechar">
              <X className="icone" aria-hidden />
            </button>
          </div>
          <ul className="opcoes-mais">
            <li>
              <Link className="opcao-mais" href="/conversa" onClick={fechar}>
                <MessageSquarePlus className="icone" aria-hidden />
                <strong>Trazer conversa</strong>
                <small>Cole ou importe do WhatsApp. O Prosa acha o cliente.</small>
              </Link>
            </li>
            <li>
              <Link className="opcao-mais" href="/clientes/novo" onClick={fechar}>
                <UserPlus className="icone" aria-hidden />
                <strong>Cliente novo</strong>
                <small>Cadastrar à mão, em poucos campos.</small>
              </Link>
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}

/**
 * Navegação do perfil: barra embaixo no celular (com o + no meio) e menu lateral no
 * computador. A página atual fica marcada para leitor de tela e para quem vê.
 */
export function Navegacao({
  itens,
  comMais,
  nome,
  papel,
  sair,
}: {
  itens: ItemDoMenu[];
  comMais: boolean;
  nome: string;
  papel: string;
  sair: () => Promise<void>;
}) {
  const caminho = usePathname();
  const meio = Math.ceil(itens.length / 2);
  return (
    <nav aria-label="Principal" className="navegacao">
      <Link href="/" className="marca navegacao-marca" aria-label="prosa., ir para o início">
        <Logo altura={38} />
      </Link>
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
        <Link href="/perfil" className="quem" aria-current={caminho === "/perfil" ? "page" : undefined}>
          <Avatar nome={nome} />
          <span className="quem-nome">
            {nome}
            <small>{papel} · Meu perfil</small>
          </span>
        </Link>
        <form action={sair}>
          <button className="botao claro pequeno largo-total">
            <LogOut className="icone" aria-hidden />
            Sair
          </button>
        </form>
      </div>
    </nav>
  );
}
