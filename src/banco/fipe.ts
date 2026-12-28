import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type TipoDeVeiculo, tipoDoVeiculo } from "@/motor/assistente";
import { acharMarca, acharVersoes, chaveDoCarro, type Faixa, faixaDosPrecos, lerPreco, type Marca, type Modelo } from "@/motor/fipe";
import type { Database } from "./tipos";

/**
 * RN-28: consulta a tabela FIPE pela API pública (fipe.parallelum.com.br, sem
 * chave, 1.000 consultas por dia) e guarda a faixa na ficha. Cada resposta
 * fica em cache por 7 dias: a FIPE muda uma vez por mês. Vale para carro, moto
 * e caminhão: começa pela tabela que o nome sugere e tenta as outras.
 */

type BancoDoServidor = SupabaseClient<Database>;
/** Busca uma URL da FIPE. Os testes trocam por respostas gravadas. */
export type Buscar = (url: string) => Promise<unknown>;

const BASE = "https://fipe.parallelum.com.br/api/v2";
const TABELA: Record<TipoDeVeiculo, string> = { carro: "cars", moto: "motorcycles", caminhao: "trucks" };
const NAO_RESPONDEU = "A FIPE não respondeu agora.";
const CACHE_MS = 7 * 24 * 3600 * 1000;
const MAXIMO_DE_VERSOES = 12;

export const buscarNaFipe: Buscar = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`FIPE respondeu ${r.status}`);
  return r.json();
};

async function comCache(banco: BancoDoServidor, buscar: Buscar, url: string): Promise<unknown> {
  const { data } = await banco.from("fipe_consultas").select("resposta, consultado_em").eq("url", url).maybeSingle();
  if (data && Date.now() - new Date(data.consultado_em).getTime() < CACHE_MS) return data.resposta;
  const resposta = await buscar(url);
  await banco.from("fipe_consultas").upsert({ url, resposta: resposta as never, consultado_em: new Date().toISOString() });
  return resposta;
}

const lista = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);

export type CarroDaFicha = { marca: string | null; modelo: string | null; ano: number | null };
export type ResultadoDaFipe = { tipo: "achou"; faixa: Faixa; veiculo: TipoDeVeiculo } | { tipo: "nao_achou"; motivo: string };

export async function consultarFipe(banco: BancoDoServidor, carro: CarroDaFicha, buscar: Buscar = buscarNaFipe): Promise<ResultadoDaFipe> {
  if (!carro.modelo || !carro.ano) return { tipo: "nao_achou", motivo: "Falta o modelo ou o ano do veículo." };
  const primeiro = tipoDoVeiculo(carro.marca, carro.modelo);
  const ordem: TipoDeVeiculo[] = [primeiro, ...(["carro", "moto", "caminhao"] as const).filter((t) => t !== primeiro)];
  let motivo: string | null = null;
  for (const [i, veiculo] of ordem.entries()) {
    const r = await consultarNaTabela(banco, veiculo, carro, buscar);
    if (r.tipo === "achou") return r;
    // Fora do ar na primeira tabela: não adianta tentar as outras agora.
    if (i === 0 && r.motivo === NAO_RESPONDEU) return r;
    motivo ??= r.motivo;
  }
  return { tipo: "nao_achou", motivo: motivo ?? "Não achei o veículo na FIPE." };
}

async function consultarNaTabela(banco: BancoDoServidor, veiculo: TipoDeVeiculo, carro: CarroDaFicha, buscar: Buscar): Promise<ResultadoDaFipe> {
  if (!carro.modelo || !carro.ano) return { tipo: "nao_achou", motivo: "Falta o modelo ou o ano do veículo." };
  const API = `${BASE}/${TABELA[veiculo]}`;
  try {
    const marcas: Marca[] = lista(await comCache(banco, buscar, `${API}/brands`)).map((m) => ({ codigo: String(m.code), nome: String(m.name) }));
    const marca = acharMarca(marcas, carro.marca, carro.modelo);
    if (!marca) return { tipo: "nao_achou", motivo: "Não achei a marca na FIPE." };

    const anos = lista(await comCache(banco, buscar, `${API}/brands/${marca.codigo}/years`))
      .map((a) => String(a.code))
      .filter((c) => c.startsWith(`${carro.ano}-`));
    if (anos.length === 0) return { tipo: "nao_achou", motivo: `A FIPE não tem ${marca.nome} de ${carro.ano}.` };

    const versoes: { ano: string; modelo: Modelo }[] = [];
    for (const ano of anos) {
      const modelos: Modelo[] = lista(await comCache(banco, buscar, `${API}/brands/${marca.codigo}/years/${ano}/models`)).map((m) => ({ codigo: String(m.code), nome: String(m.name) }));
      for (const v of acharVersoes(modelos, carro.modelo)) versoes.push({ ano, modelo: v });
    }
    if (versoes.length === 0) return { tipo: "nao_achou", motivo: `Não achei o ${carro.modelo} ${carro.ano} na FIPE.` };

    const precos = await Promise.all(
      versoes.slice(0, MAXIMO_DE_VERSOES).map(async ({ ano, modelo }) => {
        const p = (await comCache(banco, buscar, `${API}/brands/${marca.codigo}/models/${modelo.codigo}/years/${ano}`)) as Record<string, unknown>;
        const valor = lerPreco(String(p?.price ?? ""));
        return valor ? { valor, modelo: String(p.model ?? modelo.nome), referencia: String(p.referenceMonth ?? "") } : null;
      }),
    );
    const faixa = faixaDosPrecos(precos.filter((p): p is NonNullable<typeof p> => p !== null));
    return faixa ? { tipo: "achou", faixa, veiculo } : { tipo: "nao_achou", motivo: "A FIPE não devolveu preço." };
  } catch (e) {
    console.error("FIPE:", e instanceof Error ? e.message : e);
    return { tipo: "nao_achou", motivo: NAO_RESPONDEU };
  }
}

/** Consulta e guarda na ficha, só se o carro mudou desde a última consulta (ou se forçar). */
export async function atualizarFipeDoCliente(banco: BancoDoServidor, clienteId: string, opcoes: { forcar?: boolean; buscar?: Buscar } = {}): Promise<ResultadoDaFipe | null> {
  const { data: c } = await banco.from("clientes").select("veiculo_marca, veiculo_modelo, veiculo_ano, fipe_chave").eq("id", clienteId).maybeSingle();
  if (!c) return null;
  const chave = chaveDoCarro(c.veiculo_marca, c.veiculo_modelo, c.veiculo_ano);
  if (!chave) return null;
  if (!opcoes.forcar && chave === c.fipe_chave) return null;
  const r = await consultarFipe(banco, { marca: c.veiculo_marca, modelo: c.veiculo_modelo, ano: c.veiculo_ano }, opcoes.buscar);
  const agora = new Date().toISOString();
  await banco
    .from("clientes")
    .update(
      r.tipo === "achou"
        ? {
            fipe_chave: chave,
            fipe_minimo: r.faixa.minimo,
            fipe_maximo: r.faixa.maximo,
            fipe_versoes: r.faixa.versoes,
            fipe_descricao: r.faixa.descricao?.slice(0, 200) ?? null,
            fipe_referencia: r.faixa.referencia.slice(0, 40),
            fipe_consultado_em: agora,
          }
        : { fipe_chave: chave, fipe_minimo: null, fipe_maximo: null, fipe_versoes: null, fipe_descricao: null, fipe_referencia: null, fipe_consultado_em: agora },
    )
    .eq("id", clienteId);
  return r;
}
