import { Calculator, ChevronLeft, ChevronRight, PlugZap, Receipt, Tags, UserRoundCog, Users } from "lucide-react";
import Link from "next/link";
import { carregarLigacoes, carregarMarcadores, carregarTabelaDePrecos } from "@/banco/ajustes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Cabecalho, Cartao } from "@/componentes/base";
import { EscolherTema } from "@/componentes/escolher-tema";
import { GerenciarMarcadores } from "@/componentes/gerenciar-marcadores";
import { SimularCotacao } from "@/componentes/simular-cotacao";
import { TabelaDePrecos } from "@/componentes/tabela-de-precos";
import { FUSO } from "@/motor/datas";
import { MAXIMO_DE_MARCADORES } from "@/motor/marcadores";
import { apagarMarcador, criarMarcador, salvarMarcador, salvarTabela } from "./acoes";

export const metadata = { title: "Ajustes · Prosa" };

const QUANDO = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** As partes dos ajustes, por assunto: o que é da venda, do time, do sistema e de quem está usando. */
const GRUPOS = [
  {
    nome: "Vendas",
    partes: [
      { id: "precos", nome: "Tabela de preços", apoio: "As faixas da cotação e a simulação", icone: Receipt },
      { id: "marcadores", nome: "Marcadores", apoio: "As etiquetas que o time põe nos clientes", icone: Tags },
    ],
  },
  { nome: "Time", partes: [{ id: "equipe", nome: "Equipe", apoio: "Quem tem acesso ao Prosa", icone: Users }] },
  { nome: "Sistema", partes: [{ id: "ligacoes", nome: "WhatsApp e IA", apoio: "Se estão ligados e o uso de hoje", icone: PlugZap }] },
  { nome: "Sua conta", partes: [{ id: "conta", nome: "Aparência e perfil", apoio: "Tema, foto, nome e senha", icone: UserRoundCog }] },
] as const;
type Parte = (typeof GRUPOS)[number]["partes"][number]["id"];
const PARTES = GRUPOS.flatMap((g) => g.partes.map((p) => p.id as Parte));

function Ligacao({ nome, ligada, children }: { nome: string; ligada: boolean; children: React.ReactNode }) {
  return (
    <li className="ligacao">
      <strong>{nome}</strong>
      <span className={ligada ? "etiqueta situacao-aplicada" : "etiqueta alerta-etiqueta"}>{ligada ? "Configurado" : "Não configurado"}</span>
      <p className="suave">{children}</p>
    </li>
  );
}

async function Precos() {
  const tabela = await carregarTabelaDePrecos(await bancoDoUsuario());
  return (
    <div className="com-lado">
      <Cartao titulo="Tabela de preços">
        <p className="suave">A cotação da ficha usa a faixa em que o valor FIPE do carro cai.</p>
        <TabelaDePrecos tabela={tabela} acao={salvarTabela} />
      </Cartao>
      <Cartao
        titulo={
          <>
            <Calculator className="icone" aria-hidden /> Simular cotação
          </>
        }
        classe="com-icone"
      >
        <SimularCotacao tabela={tabela} />
      </Cartao>
    </div>
  );
}

async function Marcadores() {
  const marcadores = await carregarMarcadores(await bancoDoUsuario());
  return (
    <Cartao titulo="Marcadores" contador={marcadores.length}>
      <p className="suave">Etiquetas que o time põe nos clientes, na ficha, e que filtram a lista.</p>
      <GerenciarMarcadores marcadores={marcadores} maximo={MAXIMO_DE_MARCADORES} acoes={{ criar: criarMarcador, salvar: salvarMarcador, apagar: apagarMarcador }} />
    </Cartao>
  );
}

async function Equipe() {
  const { data } = await (await bancoDoUsuario()).from("perfis").select("ativo, papel");
  const todos = data ?? [];
  const comAcesso = todos.filter((p) => p.ativo);
  const numeros = [
    { rotulo: comAcesso.length === 1 ? "pessoa com acesso" : "pessoas com acesso", valor: comAcesso.length },
    { rotulo: "consultores", valor: comAcesso.filter((p) => p.papel === "consultor").length },
    { rotulo: "gestores", valor: comAcesso.filter((p) => p.papel === "gestor").length },
    { rotulo: "acessos desativados", valor: todos.length - comAcesso.length },
  ];
  return (
    <Cartao titulo="Equipe">
      <dl className="numeros-da-equipe">
        {numeros.map((n) => (
          <div key={n.rotulo}>
            <dd>{n.valor}</dd>
            <dt>{n.rotulo}</dt>
          </div>
        ))}
      </dl>
      <p className="suave">Criar usuário, trocar foto e senha, passar a carteira e desativar acesso ficam em Pessoas.</p>
      <Link className="botao" href="/pessoas">
        Abrir Pessoas
      </Link>
    </Cartao>
  );
}

async function Ligacoes() {
  const { whatsapp, ia } = await carregarLigacoes();
  return (
    <Cartao titulo="WhatsApp e IA">
      <ul className="ligacoes">
        <Ligacao nome="WhatsApp oficial" ligada={whatsapp.ligado}>
          {whatsapp.ultimaMensagemEm ? `Último aviso recebido em ${QUANDO.format(new Date(whatsapp.ultimaMensagemEm))}.` : "Nenhum aviso recebido ainda."} Assistente{" "}
          {whatsapp.assistente ? "ligado" : "desligado"} para a equipe.
        </Ligacao>
        <Ligacao nome="Leitura por IA" ligada={ia.ligada}>
          Cada pessoa tem {ia.limite} leituras por dia neste ambiente. {ia.usoDeHoje.length ? "Uso de hoje:" : "Ninguém usou hoje."}
        </Ligacao>
        {ia.usoDeHoje.length > 0 && (
          <li>
            <ul className="uso-da-ia" aria-label="Leituras de hoje, por pessoa">
              {ia.usoDeHoje.map((u) => (
                <li key={u.nome}>
                  <span>{u.nome}</span>
                  <span className="suave">
                    {u.leituras} de {ia.limite}
                  </span>
                  <span className="barra-de-uso" aria-hidden>
                    <span style={{ inlineSize: `${Math.min(100, Math.round((u.leituras / ia.limite) * 100))}%` }} data-cheia={u.leituras >= ia.limite || undefined} />
                  </span>
                </li>
              ))}
            </ul>
          </li>
        )}
      </ul>
      <p className="suave">As chaves do WhatsApp e da IA ficam no servidor e não aparecem nem mudam por aqui.</p>
    </Cartao>
  );
}

function Conta() {
  return (
    <div className="pilha">
      <Cartao titulo="Aparência">
        <EscolherTema />
      </Cartao>
      <Cartao titulo="Seu perfil">
        <p className="suave">Sua foto, seu nome, seu WhatsApp e sua senha.</p>
        <Link className="botao claro" href="/perfil">
          Abrir Meu perfil
        </Link>
      </Cartao>
    </div>
  );
}

const TELAS: Record<Parte, () => React.ReactNode> = { precos: Precos, marcadores: Marcadores, equipe: Equipe, ligacoes: Ligacoes, conta: Conta };

/**
 * RN-36: o que o gestor ajusta no Prosa, por assunto. Só entra aqui o que muda alguma coisa de verdade.
 * No computador, o menu fica ao lado e a parte aberta ao centro; no celular, o menu é a tela e cada parte abre sozinha.
 */
export default async function Ajustes({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  await exigirGestor();
  const { aba } = await searchParams;
  const escolhida = PARTES.find((p) => p === aba);
  const aberta: Parte = escolhida ?? "precos";
  const Tela = TELAS[aberta];

  return (
    <div className="pagina">
      <Cabecalho titulo="Ajustes" apoio="Vendas, time, sistema e a sua conta." />
      <div className="ajustes" data-escolhida={escolhida ? "" : undefined}>
        <nav className="menu-dos-ajustes" aria-label="Partes dos ajustes">
          {GRUPOS.map((g) => (
            <section key={g.nome}>
              <h2>{g.nome}</h2>
              <ul>
                {g.partes.map(({ id, nome, apoio, icone: Icone }) => (
                  <li key={id}>
                    <Link href={`/ajustes?aba=${id}`} aria-current={id === aberta ? "page" : undefined} scroll={false}>
                      <Icone className="icone" aria-hidden />
                      <span>
                        <strong>{nome}</strong>
                        <small>{apoio}</small>
                      </span>
                      <ChevronRight className="icone seta" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <div className="parte-dos-ajustes">
          <Link href="/ajustes" className="voltar-aos-ajustes" scroll={false}>
            <ChevronLeft className="icone" aria-hidden /> Todos os ajustes
          </Link>
          <Tela />
        </div>
      </div>
    </div>
  );
}
