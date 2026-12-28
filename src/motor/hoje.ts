import { contarDias, type Dia, diaEmSaoPaulo, diasEntre } from "./datas";
import { type ClienteDoDia, diasSemConversa, estaEsfriando } from "./esfriando";
import { estaAtiva, type Temperatura } from "./funil";

/** RN-10: os grupos da tela Hoje, nesta ordem. */
export const GRUPOS_HOJE = ["atrasados", "para_hoje", "esfriando", "novos", "sem_proximo_passo"] as const;
export type GrupoHoje = (typeof GRUPOS_HOJE)[number];

export const ROTULO_GRUPO: Record<GrupoHoje, string> = {
  atrasados: "Atrasados",
  para_hoje: "Para hoje",
  esfriando: "Esfriando",
  novos: "Novos",
  sem_proximo_passo: "Sem próximo passo",
};

export type ItemHoje<C extends ClienteDoDia = ClienteDoDia> = { cliente: C; motivo: string };
export type SecaoHoje<C extends ClienteDoDia = ClienteDoDia> = { grupo: GrupoHoje; rotulo: string; itens: ItemHoje<C>[] };

const PESO_TEMPERATURA: Record<Temperatura, number> = { quente: 0, morno: 1, frio: 2 };

/** O primeiro grupo em que o cliente se encaixa, ou null se ele não entra no Hoje. */
export function grupoDoCliente(cliente: ClienteDoDia, hoje: Dia): GrupoHoje | null {
  if (!estaAtiva(cliente.etapa)) return null;
  const { proximoContatoEm } = cliente;
  if (proximoContatoEm && proximoContatoEm < hoje) return "atrasados";
  if (proximoContatoEm === hoje) return "para_hoje";
  if (estaEsfriando(cliente, hoje)) return "esfriando";
  if (proximoContatoEm) return null; // combinado para depois: hoje não é dia dele
  if (cliente.etapa === "novo" && !cliente.ultimaConversaEm) return "novos";
  return "sem_proximo_passo";
}

const DEPOIS_DE: Record<string, string> = {
  novo: "",
  conversando: "",
  cotacao_enviada: " depois da cotação",
  negociando: " na negociação",
};

/** O motivo, em português, de o cliente estar naquele grupo. */
export function motivoDoCliente(cliente: ClienteDoDia, grupo: GrupoHoje, hoje: Dia): string {
  const passo = cliente.proximoPasso?.trim();
  switch (grupo) {
    case "atrasados": {
      const atraso = diasEntre(cliente.proximoContatoEm ?? hoje, hoje);
      return passo ? `${passo} · atrasado há ${contarDias(atraso)}` : `Contato atrasado há ${contarDias(atraso)}`;
    }
    case "para_hoje": {
      const as = cliente.proximoContatoHora ? ` às ${cliente.proximoContatoHora}` : "";
      return passo ? `${passo} · combinado para hoje${as}` : `Contato combinado para hoje${as}`;
    }
    case "esfriando": {
      const dias = contarDias(diasSemConversa(cliente, hoje));
      if (!cliente.ultimaConversaEm) return `Cadastrado há ${dias} e ainda sem conversa`;
      return `${dias} sem conversa${DEPOIS_DE[cliente.etapa] ?? ""}`;
    }
    case "novos":
      return "Cliente novo, ainda sem conversa";
    case "sem_proximo_passo":
      return "Nenhum próximo passo combinado";
  }
}

function instanteDaUltimaConversa(cliente: ClienteDoDia): number {
  return new Date(cliente.ultimaConversaEm ?? cliente.criadoEm).getTime();
}

/** Quente, depois morno, depois frio; no empate, quem está há mais tempo sem conversa. */
function compararNoGrupo(a: ClienteDoDia, b: ClienteDoDia): number {
  const temperatura = PESO_TEMPERATURA[a.temperatura] - PESO_TEMPERATURA[b.temperatura];
  if (temperatura !== 0) return temperatura;
  const tempo = instanteDaUltimaConversa(a) - instanteDaUltimaConversa(b);
  if (tempo !== 0) return tempo;
  return a.nome.localeCompare(b.nome, "pt-BR");
}

/** RN-10: monta a tela Hoje. Grupos vazios ficam de fora. */
export function montarHoje<C extends ClienteDoDia>(clientes: C[], hoje: Dia): SecaoHoje<C>[] {
  const porGrupo = new Map<GrupoHoje, C[]>();
  for (const cliente of clientes) {
    const grupo = grupoDoCliente(cliente, hoje);
    if (!grupo) continue;
    porGrupo.set(grupo, [...(porGrupo.get(grupo) ?? []), cliente]);
  }
  return GRUPOS_HOJE.flatMap((grupo) => {
    const doGrupo = porGrupo.get(grupo);
    if (!doGrupo?.length) return [];
    const itens = [...doGrupo].sort(compararNoGrupo).map((cliente) => ({ cliente, motivo: motivoDoCliente(cliente, grupo, hoje) }));
    return [{ grupo, rotulo: ROTULO_GRUPO[grupo], itens }];
  });
}

/** Dia da última conversa, para a tela mostrar "há 3 dias". */
export function diaDaUltimaConversa(cliente: ClienteDoDia): Dia {
  return diaEmSaoPaulo(cliente.ultimaConversaEm ?? cliente.criadoEm);
}

/**
 * RN-21: a mensagem que vai pronta no botão do WhatsApp. A da IA vem primeiro;
 * sem ela, uma mensagem curta que combina com o motivo do cliente estar no Hoje.
 */
export function mensagemDoDia(cliente: ClienteDoDia & { mensagemSugerida: string | null }, grupo: GrupoHoje | null, nomeDoConsultor: string): string {
  if (cliente.mensagemSugerida?.trim()) return cliente.mensagemSugerida.trim();
  const nome = cliente.nome.trim().split(/\s+/)[0] ?? "";
  const eu = nomeDoConsultor.trim().split(/\s+/)[0] ?? "";
  switch (grupo) {
    case "novos":
      return `Oi, ${nome}! Aqui é ${eu}, da proteção veicular. Vi seu contato e posso te passar uma cotação agora. Qual é o seu carro?`;
    case "esfriando":
      return cliente.etapa === "cotacao_enviada"
        ? `Oi, ${nome}! Conseguiu olhar a cotação que te mandei? Se quiser, ajusto alguma coisa.`
        : `Oi, ${nome}! Tudo bem? Passando para saber se ainda posso te ajudar com a proteção do seu carro.`;
    case "atrasados":
    case "para_hoje":
      return `Oi, ${nome}! Combinamos de falar. Tem um minutinho agora?`;
    default:
      return `Oi, ${nome}! Tudo bem?`;
  }
}
