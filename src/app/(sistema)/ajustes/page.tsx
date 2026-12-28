import { Calculator, Palette, PlugZap, Receipt, Tags, Users } from "lucide-react";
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
const PARTES = [
  { id: "precos", nome: "Preços", icone: Receipt },
  { id: "marcadores", nome: "Marcadores", icone: Tags },
  { id: "ligacoes", nome: "Ligações", icone: PlugZap },
  { id: "equipe", nome: "Equipe", icone: Users },
  { id: "aparencia", nome: "Aparência", icone: Palette },
] as const;

function Ligacao({ nome, ligada, children }: { nome: string; ligada: boolean; children: React.ReactNode }) {
  return (
    <li className="ligacao">
      <strong>{nome}</strong>
      <span className={ligada ? "etiqueta situacao-aplicada" : "etiqueta alerta-etiqueta"}>{ligada ? "Configurado" : "Não configurado"}</span>
      <p className="suave">{children}</p>
    </li>
  );
}

/** RN-36: o que o gestor ajusta no Prosa. Só entra aqui o que muda alguma coisa de verdade. */
export default async function Ajustes() {
  await exigirGestor();
  const banco = await bancoDoUsuario();
  const [tabela, marcadores, { whatsapp, ia }, time] = await Promise.all([
    carregarTabelaDePrecos(banco),
    carregarMarcadores(banco),
    carregarLigacoes(),
    banco.from("perfis").select("ativo, papel"),
  ]);
  const comAcesso = (time.data ?? []).filter((p) => p.ativo);
  const consultores = comAcesso.filter((p) => p.papel === "consultor").length;
  const desativados = (time.data ?? []).length - comAcesso.length;

  return (
    <div className="pagina">
      <Cabecalho titulo="Ajustes" apoio="Preços, marcadores, ligações, equipe e aparência." />
      <nav className="partes-dos-ajustes" aria-label="Partes dos ajustes">
        {PARTES.map(({ id, nome, icone: Icone }) => (
          <a key={id} href={`#${id}`}>
            <Icone className="icone" aria-hidden />
            {nome}
          </a>
        ))}
      </nav>
      <div className="com-lado">
        <div className="pilha">
          <Cartao titulo="Tabela de preços" ancora="precos">
            <p className="suave">A cotação da ficha usa a faixa em que o valor FIPE do carro cai.</p>
            <TabelaDePrecos tabela={tabela} acao={salvarTabela} />
          </Cartao>
          <Cartao titulo="Marcadores" contador={marcadores.length} ancora="marcadores">
            <p className="suave">Etiquetas que o time põe nos clientes, na ficha, e que filtram a lista.</p>
            <GerenciarMarcadores marcadores={marcadores} maximo={MAXIMO_DE_MARCADORES} acoes={{ criar: criarMarcador, salvar: salvarMarcador, apagar: apagarMarcador }} />
          </Cartao>
        </div>
        <div className="pilha">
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
          <Cartao titulo="Ligações" ancora="ligacoes">
            <ul className="ligacoes">
              <Ligacao nome="WhatsApp oficial" ligada={whatsapp.ligado}>
                {whatsapp.ultimaMensagemEm ? `Último aviso recebido em ${QUANDO.format(new Date(whatsapp.ultimaMensagemEm))}.` : "Nenhum aviso recebido ainda."} Assistente{" "}
                {whatsapp.assistente ? "ligado" : "desligado"} para a equipe.
              </Ligacao>
              <Ligacao nome="Leitura por IA" ligada={ia.ligada}>
                {ia.limite} leituras por pessoa a cada dia. {ia.usoDeHoje.length ? "Uso de hoje:" : "Ninguém usou hoje."}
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
          </Cartao>
          <Cartao titulo="Equipe" ancora="equipe">
            <p>
              <strong>{comAcesso.length}</strong> {comAcesso.length === 1 ? "pessoa com acesso" : "pessoas com acesso"}
              {`, ${consultores === 1 ? "1 consultor" : `${consultores} consultores`}`}
              {desativados > 0 && `. ${desativados === 1 ? "1 acesso desativado" : `${desativados} acessos desativados`}`}.
            </p>
            <Link className="botao claro" href="/pessoas">
              Cuidar do time
            </Link>
          </Cartao>
          <Cartao titulo="Aparência" ancora="aparencia">
            <EscolherTema />
          </Cartao>
        </div>
      </div>
    </div>
  );
}
