import { type Dia, contarDias, diasEntre } from "./datas";
import { estaEsfriando } from "./esfriando";
import { ETAPAS_ATIVAS, estaAtiva, ROTULO_ETAPA } from "./funil";
import type { Painel } from "./paineis";
import { ultimoDoMes } from "./periodos";
import { listarNomes } from "./radar";
import { type ClienteDoTime, precisaDeAtencao } from "./time";

/**
 * RN-33: o Radar do gestor. Cada aviso diz o que é, a prova em números e o que fazer.
 * Só aparece o que pede ação; sem problema, sem aviso.
 */
export type TipoDeAvisoDoTime = "meta" | "quentes" | "atrasados" | "cotacoes" | "gargalo" | "objecao";
export type AvisoDoTime = { tipo: TipoDeAvisoDoTime; grave: boolean; titulo: string; prova: string; acao: { rotulo: string; href: string } };

/** Quantas vendas o mês fecha se o ritmo até hoje continuar. */
export function projetarMes(vendas: number, hoje: Dia): number {
  const passados = Number(hoje.slice(8));
  const total = Number(ultimoDoMes(hoje).slice(8));
  return Math.round((vendas / passados) * total);
}

/** Gargalo: a etapa onde pelo menos 3 clientes, e metade ou mais, estão esfriando. */
const MINIMO_NO_GARGALO = 3;
/** Uma objeção vira aviso quando aparece em 3 fichas ou mais. */
const MINIMO_DA_OBJECAO = 3;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function radarDoTime(
  d: { clientes: ClienteDoTime[]; nomes: Map<string, string>; painelDoMes: Pick<Painel, "vendas" | "meta" | "objecoes"> },
  hoje: Dia,
): AvisoDoTime[] {
  const avisos: AvisoDoTime[] = [];
  const ativos = d.clientes.filter((c) => estaAtiva(c.etapa));

  const { meta, vendas, objecoes } = d.painelDoMes;
  if (meta && vendas < meta.alvo) {
    const projecao = projetarMes(vendas, hoje);
    const restam = diasEntre(hoje, ultimoDoMes(hoje));
    if (projecao < meta.alvo) {
      avisos.push({
        tipo: "meta",
        grave: true,
        titulo: "Meta do mês em risco",
        prova: `${plural(vendas, "venda", "vendas")} de ${meta.alvo}. No ritmo de hoje, o mês fecha com ${projecao}. ${restam === 0 ? "Hoje é o último dia." : `Faltam ${contarDias(restam)}.`}`,
        acao: { rotulo: "Ver quem está negociando", href: "/clientes?etapa=negociando" },
      });
    }
  }

  const quentes = precisaDeAtencao(d.clientes, hoje);
  if (quentes.length > 0) {
    avisos.push({
      tipo: "quentes",
      grave: true,
      titulo: plural(quentes.length, "cliente quente esfriando", "clientes quentes esfriando"),
      prova: `${listarNomes(quentes.map((c) => c.nome))}. O mais parado está há ${contarDias(quentes[0]!.diasParado)} sem conversa.`,
      acao: { rotulo: "Ver os quentes", href: "/clientes?temperatura=quente&situacao=esfriando" },
    });
  }

  const atrasados = ativos.filter((c) => c.proximoContatoEm !== null && c.proximoContatoEm < hoje);
  if (atrasados.length > 0) {
    const porConsultor = new Map<string, number>();
    for (const c of atrasados) porConsultor.set(c.consultorId, (porConsultor.get(c.consultorId) ?? 0) + 1);
    const [quem, quantos] = [...porConsultor].sort((a, b) => b[1] - a[1])[0]!;
    avisos.push({
      tipo: "atrasados",
      grave: true,
      titulo: plural(atrasados.length, "retorno atrasado", "retornos atrasados"),
      prova: porConsultor.size === 1 ? `Com ${d.nomes.get(quem) ?? "consultor desativado"}.` : `${d.nomes.get(quem) ?? "Um consultor desativado"} tem ${quantos}, a maior parte.`,
      acao: { rotulo: "Ver os atrasados", href: "/clientes?situacao=atrasados" },
    });
  }

  const cotacoes = ativos.filter((c) => c.etapa === "cotacao_enviada" && estaEsfriando(c, hoje));
  if (cotacoes.length > 0) {
    avisos.push({
      tipo: "cotacoes",
      grave: false,
      titulo: plural(cotacoes.length, "cotação sem resposta", "cotações sem resposta"),
      prova: `${listarNomes(cotacoes.map((c) => c.nome))} ${cotacoes.length === 1 ? "recebeu o preço e parou" : "receberam o preço e pararam"} de conversar.`,
      acao: { rotulo: "Ver as cotações", href: "/clientes?etapa=cotacao_enviada&situacao=esfriando" },
    });
  }

  const gargalo = ETAPAS_ATIVAS.map((etapa) => {
    const naEtapa = ativos.filter((c) => c.etapa === etapa);
    return { etapa, total: naEtapa.length, parados: naEtapa.filter((c) => estaEsfriando(c, hoje)).length };
  })
    .filter((e) => e.etapa !== "cotacao_enviada" && e.parados >= MINIMO_NO_GARGALO && e.parados * 2 >= e.total)
    .sort((a, b) => b.parados / b.total - a.parados / a.total)[0];
  if (gargalo) {
    avisos.push({
      tipo: "gargalo",
      grave: false,
      titulo: `O funil trava em ${ROTULO_ETAPA[gargalo.etapa]}`,
      prova: `${gargalo.parados} dos ${gargalo.total} clientes desta etapa estão esfriando.`,
      acao: { rotulo: "Ver a etapa", href: `/clientes?etapa=${gargalo.etapa}&situacao=esfriando` },
    });
  }

  const objecao = objecoes[0];
  if (objecao && objecao.total >= MINIMO_DA_OBJECAO) {
    avisos.push({
      tipo: "objecao",
      grave: false,
      titulo: "A objeção que mais se repete",
      prova: `“${objecao.objecao}” aparece em ${objecao.total} fichas. Vale combinar uma resposta com o time.`,
      acao: { rotulo: "Ver as fichas", href: `/clientes?q=${encodeURIComponent(objecao.objecao)}` },
    });
  }
  return avisos;
}
