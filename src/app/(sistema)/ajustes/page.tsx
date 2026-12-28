import { carregarLigacoes, carregarTabelaDePrecos } from "@/banco/ajustes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Cabecalho, Cartao } from "@/componentes/base";
import { TabelaDePrecos } from "@/componentes/tabela-de-precos";
import { FUSO } from "@/motor/datas";
import { salvarTabela } from "./acoes";

export const metadata = { title: "Ajustes · Prosa" };

const QUANDO = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function Ligacao({ nome, ligada, children }: { nome: string; ligada: boolean; children: React.ReactNode }) {
  return (
    <li className="ligacao">
      <strong>{nome}</strong>
      <span className={ligada ? "etiqueta situacao-aplicada" : "etiqueta alerta-etiqueta"}>{ligada ? "Configurado" : "Não configurado"}</span>
      <p className="suave">{children}</p>
    </li>
  );
}

/** RN-36: a tabela de preços e a situação real das ligações do Prosa. */
export default async function Ajustes() {
  await exigirGestor();
  const [tabela, { whatsapp, ia }] = await Promise.all([carregarTabelaDePrecos(await bancoDoUsuario()), carregarLigacoes()]);
  return (
    <div className="pagina">
      <Cabecalho titulo="Ajustes" apoio="Preços da cotação e ligações do Prosa." />
      <div className="com-lado">
      <Cartao titulo="Tabela de preços">
        <p className="suave">A cotação da ficha usa a faixa em que o valor FIPE do carro cai.</p>
        <TabelaDePrecos tabela={tabela} acao={salvarTabela} />
      </Cartao>
      <Cartao titulo="Ligações">
        <ul className="ligacoes">
          <Ligacao nome="WhatsApp oficial" ligada={whatsapp.ligado}>
            {whatsapp.ultimaMensagemEm ? `Último aviso recebido em ${QUANDO.format(new Date(whatsapp.ultimaMensagemEm))}.` : "Nenhum aviso recebido ainda."} Assistente{" "}
            {whatsapp.assistente ? "ligado" : "desligado"} para a equipe.
          </Ligacao>
          <Ligacao nome="Leitura por IA" ligada={ia.ligada}>
            {ia.limite} leituras por pessoa a cada dia.{" "}
            {ia.usoDeHoje.length ? `Hoje: ${ia.usoDeHoje.map((u) => `${u.nome}, ${u.leituras}`).join("; ")}.` : "Ninguém usou hoje."}
          </Ligacao>
        </ul>
      </Cartao>
      </div>
    </div>
  );
}
