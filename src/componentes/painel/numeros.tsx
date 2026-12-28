import { ArrowDown, ArrowUp, CalendarClock, CircleDollarSign, Clock3, FileText, type LucideIcon, Percent, TrendingUp, UserPlus } from "lucide-react";
import { type Comparacao, comparar, type Painel, textoDoTempo } from "@/motor/paineis";

/** A diferença para o período anterior: seta, número e, para o leitor de tela, a frase inteira. */
function Diferenca({ c, texto = String }: { c: Comparacao | null; texto?: (n: number) => string }) {
  if (!c) return null;
  if (c.direcao === "igual") return <small className="diferenca">igual a antes</small>;
  const Seta = c.direcao === "sobe" ? ArrowUp : ArrowDown;
  return (
    <small className={`diferenca ${c.boa ? "boa" : "ruim"}`}>
      <Seta className="icone" aria-hidden />
      {texto(c.diferenca)} {c.direcao === "sobe" ? "a mais" : "a menos"}
    </small>
  );
}

function Numero({ icone: Icone, valor, rotulo, alerta = false, diferenca }: { icone: LucideIcon; valor: string | number; rotulo: string; alerta?: boolean; diferenca?: React.ReactNode }) {
  return (
    <li className="numero">
      <Icone className="icone" aria-hidden />
      <strong className={alerta ? "numero-alerta" : undefined}>{valor}</strong>
      <span>{rotulo}</span>
      {diferenca}
    </li>
  );
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

/** Os seis números do período, cada um com a diferença para o período anterior (RN-32). */
export function NumerosDoPainel({ p, antes }: { p: Painel; antes: Painel }) {
  return (
    <ul className="numeros-painel" aria-label="Números do período">
      <Numero icone={UserPlus} valor={p.leads} rotulo={plural(p.leads, "lead recebido", "leads recebidos")} diferenca={<Diferenca c={comparar(p.leads, antes.leads)} />} />
      <Numero icone={FileText} valor={p.propostas} rotulo={plural(p.propostas, "proposta enviada", "propostas enviadas")} diferenca={<Diferenca c={comparar(p.propostas, antes.propostas)} />} />
      <Numero icone={CircleDollarSign} valor={p.vendas} rotulo={plural(p.vendas, "venda", "vendas")} diferenca={<Diferenca c={comparar(p.vendas, antes.vendas)} />} />
      <Numero
        icone={Percent}
        valor={p.conversao === null ? "–" : `${p.conversao}%`}
        rotulo={p.conversao === null ? "conversão, nada decidido ainda" : `conversão, ${p.vendas} de ${p.vendas + p.perdidos} decididos`}
        diferenca={<Diferenca c={comparar(p.conversao, antes.conversao)} texto={(n) => `${n} ${plural(n, "ponto", "pontos")}`} />}
      />
      <Numero
        icone={Clock3}
        valor={textoDoTempo(p.primeiraRespostaMinutos)}
        rotulo={p.respondidos ? `até responder, mediana de ${p.respondidos}` : "até a primeira resposta"}
        diferenca={<Diferenca c={comparar(p.primeiraRespostaMinutos, antes.primeiraRespostaMinutos, "menor")} texto={textoDoTempo} />}
      />
      <Numero icone={CalendarClock} valor={p.atrasados} alerta={p.atrasados > 0} rotulo={plural(p.atrasados, "retorno atrasado agora", "retornos atrasados agora")} />
    </ul>
  );
}

export function PrevisaoDoMes({ p }: { p: Painel }) {
  return (
    <p className="previsao">
      <TrendingUp className="icone" aria-hidden />
      <span>
        <strong>
          Previsão do mês: cerca de {p.previsao} {plural(p.previsao, "venda", "vendas")}.
        </strong>{" "}
        Estimativa: as vendas feitas mais {p.ativos} {plural(p.ativos, "cliente ativo", "clientes ativos")}, cada um pela chance da etapa.
      </span>
    </p>
  );
}
