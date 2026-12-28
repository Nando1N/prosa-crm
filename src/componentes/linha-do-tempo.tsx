import Link from "next/link";
import type { Json } from "@/banco/tipos";
import type { Retorno } from "./formulario";
import { BotaoDeAcao } from "./botao-de-acao";
import { valorLegivel } from "./valor-legivel";
import { type Etapa, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, type MotivoPerda } from "@/motor/funil";

type Autor = { nome: string } | null;
type Conversa = { id: string; origem: string; texto: string; situacao: string; criada_em: string; autor: Autor };
type Evento = { id: string; tipo: string; detalhe: Json; em: string; autor: Autor };
type Mudanca = { id: string; campo: string; valor_novo: Json; situacao: string; motivo: string; trecho: string };
type Leitura = { id: string; modelo: string; resumo: string | null; erro: string | null; criada_em: string; mudancas: Mudanca[] };

export const ROTULO_CAMPO: Record<string, string> = {
  nome: "Nome",
  telefone: "Telefone",
  cidade: "Cidade",
  uf: "UF",
  veiculo_marca: "Marca",
  veiculo_modelo: "Modelo",
  veiculo_ano: "Ano",
  etapa: "Etapa",
  motivo_perda: "Motivo da perda",
  temperatura: "Temperatura",
  objecoes: "Objeções",
  interesses: "Interesses",
  proximo_passo: "Próximo passo",
  proximo_contato_em: "Próximo contato",
  resumo: "Resumo",
  email: "E-mail",
  veiculo_placa: "Placa",
  veiculo_cor: "Cor",
  veiculo_uso: "Uso",
  origem: "De onde veio",
  observacoes: "Observações",
  proximo_contato_hora: "Hora",
};

const ORIGEM: Record<string, string> = {
  colada: "Conversa colada",
  print: "Print da conversa",
  arquivo: "Conversa importada",
  audio: "Áudio transcrito",
  anotacao: "Anotação",
  contato_whatsapp: "Chamou no WhatsApp",
  whatsapp: "Mensagem no WhatsApp do Prosa",
  resposta_whatsapp: "Resposta pelo WhatsApp do Prosa",
};

const SITUACAO: Record<string, string> = { aplicada: "Aplicada", pendente: "Esperando confirmação", recusada: "Recusada", desfeita: "Desfeita", descartada: "Descartada" };

function quando(instante: string) {
  return new Date(instante).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function textoDoEvento(e: Evento, nomes: Record<string, string>): string {
  const d = (e.detalhe ?? {}) as Record<string, string | null>;
  switch (e.tipo) {
    case "criado":
      return "Cliente cadastrado";
    case "etapa": {
      const para = ROTULO_ETAPA[d.para as Etapa] ?? d.para;
      const motivo = d.para === "perdido" && d.motivo_perda ? ` (${ROTULO_MOTIVO_PERDA[d.motivo_perda as MotivoPerda]}${d.motivo_perda_texto ? `: ${d.motivo_perda_texto}` : ""})` : "";
      return `Etapa: ${ROTULO_ETAPA[d.de as Etapa] ?? d.de} → ${para}${motivo}`;
    }
    case "reaberto":
      return `Reaberto: ${ROTULO_ETAPA[d.de as Etapa] ?? d.de} → ${ROTULO_ETAPA[d.para as Etapa] ?? d.para}`;
    case "transferencia": {
      const de = (d.de && nomes[d.de]) || "outro consultor";
      const para = (d.para && nomes[d.para]) || "outro consultor";
      return `Passado de ${de} para ${para}`;
    }
    case "temperatura":
      return `Temperatura escolhida à mão: ${d.de} → ${d.para}`;
    case "atendimento":
      return `${d.para === "assistente" ? "Assistente ligado" : "Passou para o consultor"}${d.motivo ? `: ${d.motivo}` : ""}`;
    default:
      return "Ficha alterada";
  }
}

type Item = { chave: string; em: string; conteudo: React.ReactNode };

/** Tudo o que aconteceu com o cliente, do mais novo para o mais velho (RN-16). */
export function LinhaDoTempo({
  clienteId,
  conversas,
  eventos,
  leituras,
  lerDeNovo,
  nomes = {},
}: {
  clienteId: string;
  conversas: Conversa[];
  eventos: Evento[];
  leituras: Leitura[];
  lerDeNovo: (conversaId: string) => Promise<Retorno>;
  /** Nome de cada pessoa pelo id, para a transferência. */
  nomes?: Record<string, string>;
}) {
  const itens: Item[] = [
    ...eventos.map((e) => ({
      chave: `e-${e.id}`,
      em: e.em,
      conteudo: (
        <p>
          {textoDoEvento(e, nomes)}
          {e.autor && <span className="suave"> · {e.autor.nome}</span>}
        </p>
      ),
    })),
    ...conversas.map((c) => ({
      chave: `c-${c.id}`,
      em: c.criada_em,
      conteudo: (
        <details>
          <summary>
            {ORIGEM[c.origem] ?? "Conversa"}
            {c.situacao === "nao_lida" && <span className="etiqueta alerta-etiqueta">Não lida</span>}
            {c.autor && <span className="suave"> · {c.autor.nome}</span>}
          </summary>
          <pre className="texto-conversa">{c.texto}</pre>
          {c.situacao === "nao_lida" && ["colada", "arquivo", "audio", "print"].includes(c.origem) && (
            <BotaoDeAcao acao={lerDeNovo.bind(null, c.id)} rotulo="Ler de novo" />
          )}
        </details>
      ),
    })),
    ...leituras.map((l) => ({
      chave: `l-${l.id}`,
      em: l.criada_em,
      conteudo: (
        <div>
          <p>
            <Link href={`/clientes/${clienteId}/leituras/${l.id}`}>
              {l.erro ? "A IA não conseguiu ler esta conversa" : l.modelo === "exemplo" ? "Leitura de exemplo (dados de demonstração)" : "Leitura da IA"}
            </Link>
            {l.erro && <span className="suave"> · {l.erro}</span>}
          </p>
          {l.mudancas.length > 0 && (
            <ul className="lista-simples">
              {l.mudancas.map((m) => (
                <li key={m.id}>
                  <span className={`etiqueta situacao-${m.situacao}`}>{SITUACAO[m.situacao] ?? m.situacao}</span> {ROTULO_CAMPO[m.campo] ?? m.campo}:{" "}
                  {valorLegivel(m.campo, m.valor_novo)}
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    })),
  ].sort((a, b) => new Date(b.em).getTime() - new Date(a.em).getTime());

  if (itens.length === 0) return <p className="suave">Nada ainda.</p>;
  return (
    <ol className="linha-do-tempo">
      {itens.map((i) => (
        <li key={i.chave}>
          <time dateTime={i.em}>{quando(i.em)}</time>
          <div>{i.conteudo}</div>
        </li>
      ))}
    </ol>
  );
}
