"use client";

import { Camera, ChartNoAxesColumn, KeyRound, PencilLine } from "lucide-react";
import Link from "next/link";
import { formatarTelefone } from "@/motor/telefone";
import { AcessoDaPessoa, type AcoesDoAcesso } from "./acesso-da-pessoa";
import { DadosDaPessoa } from "./dados-da-pessoa";
import { abrirFolha, Folha } from "./folha";
import type { Acao } from "./formulario";
import { type AcaoDaFoto, FotoDePerfil } from "./foto-de-perfil";
import { MenuDeAcoes } from "./menu-de-acoes";

export type PessoaDoCartao = {
  id: string;
  nome: string;
  papel: "gestor" | "consultor";
  whatsapp: string | null;
  ativo: boolean;
  ativos: number;
  foto: string | null;
  email: string | null;
  souEu: boolean;
  demonstracao: boolean;
};

/** RN-35: uma pessoa do time, com tudo o que o gestor cuida dela a um toque. */
export function CartaoDaPessoa({ pessoa: p, acoes }: { pessoa: PessoaDoCartao; acoes: AcoesDoAcesso & { dados: Acao; foto: AcaoDaFoto } }) {
  const icone = { className: "icone", "aria-hidden": true } as const;
  return (
    <li className="cartao cartao-da-pessoa" data-desativado={!p.ativo || undefined}>
      <FotoDePerfil id={p.id} nome={p.nome} foto={p.foto} acao={acoes.foto} />
      <MenuDeAcoes
        rotulo={`Ações de ${p.nome}`}
        acoes={[
          { nome: "Ver desempenho", icone: <ChartNoAxesColumn {...icone} />, href: `/pessoas/${p.id}` },
          { nome: "Mudar foto", icone: <Camera {...icone} />, aoTocar: () => abrirFolha(`foto-${p.id}`) },
          { nome: "Editar dados", icone: <PencilLine {...icone} />, aoTocar: () => abrirFolha(`dados-${p.id}`) },
          { nome: "Senha e acesso", icone: <KeyRound {...icone} />, aoTocar: () => abrirFolha(`acesso-${p.id}`) },
        ]}
      />
      <div className="pessoa-nome">
        <Link href={`/pessoas/${p.id}`}>{p.nome}</Link>
        <p className="etiquetas">
          <span className="etiqueta">{p.papel === "gestor" ? "Gestor" : "Consultor"}</span>
          {p.souEu && <span className="etiqueta">Você</span>}
          {!p.ativo && <span className="etiqueta alerta-etiqueta">Desativado</span>}
        </p>
      </div>
      <dl>
        <div>
          <dt>E-mail</dt>
          <dd title={p.email ?? undefined}>{p.email ?? "Sem e-mail"}</dd>
        </div>
        <div>
          <dt>WhatsApp</dt>
          <dd>{p.whatsapp ? formatarTelefone(p.whatsapp) : "Sem número"}</dd>
        </div>
        {p.papel === "consultor" && (
          <div>
            <dt>Em andamento</dt>
            <dd>{p.ativos === 1 ? "1 cliente" : `${p.ativos} clientes`}</dd>
          </div>
        )}
      </dl>
      <Folha id={`dados-${p.id}`} titulo={`Dados de ${p.nome}`}>
        <DadosDaPessoa acao={acoes.dados} pessoa={p} />
      </Folha>
      <Folha id={`acesso-${p.id}`} titulo={`Acesso de ${p.nome}`}>
        <AcessoDaPessoa nome={p.nome} ativo={p.ativo} souEu={p.souEu} demonstracao={p.demonstracao} acoes={acoes} />
      </Folha>
    </li>
  );
}
