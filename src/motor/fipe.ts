/**
 * RN-28: o valor FIPE do carro do cliente e a cotação pela tabela da
 * associação (decisão 0013). Funções puras: achar a marca e as versões pelo
 * nome que o cliente escreveu, ler o preço e calcular a faixa e a mensalidade.
 * O número vem da FIPE e da tabela, nunca da IA.
 */

const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Modelos populares e a marca, para quando o cliente só diz "um Onix". */
const MARCA_DO_MODELO: Record<string, string> = {
  onix: "GM - Chevrolet", prisma: "GM - Chevrolet", tracker: "GM - Chevrolet", cruze: "GM - Chevrolet", spin: "GM - Chevrolet", s10: "GM - Chevrolet", celta: "GM - Chevrolet", corsa: "GM - Chevrolet", montana: "GM - Chevrolet",
  corolla: "Toyota", etios: "Toyota", yaris: "Toyota", hilux: "Toyota", rav4: "Toyota", sw4: "Toyota",
  hb20: "Hyundai", creta: "Hyundai", tucson: "Hyundai", ix35: "Hyundai",
  gol: "VW - VolksWagen", polo: "VW - VolksWagen", virtus: "VW - VolksWagen", tcross: "VW - VolksWagen", nivus: "VW - VolksWagen", saveiro: "VW - VolksWagen", voyage: "VW - VolksWagen", fox: "VW - VolksWagen", jetta: "VW - VolksWagen", amarok: "VW - VolksWagen", up: "VW - VolksWagen", taos: "VW - VolksWagen",
  mobi: "Fiat", argo: "Fiat", cronos: "Fiat", strada: "Fiat", toro: "Fiat", uno: "Fiat", palio: "Fiat", pulse: "Fiat", fastback: "Fiat", siena: "Fiat",
  civic: "Honda", fit: "Honda", city: "Honda", hrv: "Honda", wrv: "Honda",
  ka: "Ford", ecosport: "Ford", ranger: "Ford", fiesta: "Ford", focus: "Ford",
  kwid: "Renault", sandero: "Renault", logan: "Renault", duster: "Renault", captur: "Renault", oroch: "Renault",
  compass: "Jeep", renegade: "Jeep", commander: "Jeep",
  kicks: "Nissan", versa: "Nissan", march: "Nissan", frontier: "Nissan", sentra: "Nissan",
  "208": "Peugeot", "2008": "Peugeot", "3008": "Peugeot",
  c3: "Citroën", "c4 cactus": "Citroën",
};

/** Palavras que viram outro carro: "Corolla" não é "Corolla Cross". */
const OUTRO_CARRO = ["cross", "fielder", "sw", "sportwagon", "weekend", "adventure"];

export type Marca = { codigo: string; nome: string };
export type Modelo = { codigo: string; nome: string };

/** A marca pelo nome dito pelo cliente, ou pelo modelo, quando ele não disse a marca. */
export function acharMarca(marcas: Marca[], marca: string | null, modelo: string | null): Marca | null {
  const alvo = marca ? sem(marca) : null;
  if (alvo) {
    const apelidos: Record<string, string> = { chevrolet: "gm chevrolet", gm: "gm chevrolet", vw: "vw volkswagen", volkswagen: "vw volkswagen", volks: "vw volkswagen", citroen: "citroen", mercedes: "mercedes benz" };
    const procurada = apelidos[alvo] ?? alvo;
    const exata = marcas.find((m) => sem(m.nome) === procurada) ?? marcas.find((m) => sem(m.nome).split(" ").includes(procurada)) ?? marcas.find((m) => sem(m.nome).includes(procurada));
    if (exata) return exata;
  }
  if (!modelo) return null;
  const m = sem(modelo).replace(/^(t cross)/, "tcross").replace(/^(hr v)/, "hrv").replace(/^(wr v)/, "wrv");
  const chave = Object.keys(MARCA_DO_MODELO)
    .sort((a, b) => b.length - a.length)
    .find((k) => m === k || m.startsWith(`${k} `));
  if (!chave) return null;
  return marcas.find((x) => sem(x.nome) === sem(MARCA_DO_MODELO[chave]!)) ?? null;
}

/** As versões daquele ano que batem com o que o cliente disse. */
export function acharVersoes(modelos: Modelo[], modelo: string): Modelo[] {
  const palavras = sem(modelo).replace(/^t cross\b/, "t-cross").split(" ").filter(Boolean);
  if (palavras.length === 0) return [];
  return modelos.filter((v) => {
    const nome = ` ${sem(v.nome).replace(/^t cross\b/, "t-cross")} `;
    if (!palavras.every((p) => nome.includes(` ${p} `) || (p.length >= 3 && nome.startsWith(` ${p}`)))) return false;
    if (!nome.startsWith(` ${palavras[0]} `)) return false;
    return !OUTRO_CARRO.some((o) => nome.includes(` ${o} `) && !palavras.includes(o));
  });
}

/** "R$ 129.077,00" → 129077 */
export function lerPreco(texto: string): number | null {
  const n = Number(texto.replace(/[^0-9,]/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

export type Faixa = { minimo: number; maximo: number; versoes: number; referencia: string; descricao: string | null };

export function faixaDosPrecos(precos: { valor: number; modelo: string; referencia: string }[]): Faixa | null {
  if (precos.length === 0) return null;
  const valores = precos.map((p) => p.valor);
  return {
    minimo: Math.min(...valores),
    maximo: Math.max(...valores),
    versoes: precos.length,
    referencia: precos[0]!.referencia,
    descricao: precos.length === 1 ? precos[0]!.modelo : null,
  };
}

export const reais = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);

export function textoDaFaixa(f: Pick<Faixa, "minimo" | "maximo">): string {
  return f.minimo === f.maximo ? reais(f.minimo) : `${reais(f.minimo)} a ${reais(f.maximo)}`;
}

export type LinhaDaTabela = { ate_valor: number; mensalidade: number; adesao: number };

/** A mensalidade da faixa da tabela da associação em que o valor do carro cai. */
export function linhaDaTabela(tabela: LinhaDaTabela[], valor: number): LinhaDaTabela | null {
  return [...tabela].sort((a, b) => a.ate_valor - b.ate_valor).find((l) => valor <= l.ate_valor) ?? null;
}

export type Cotacao = { mensalidadeMin: number; mensalidadeMax: number; adesao: number } | null;

export function cotar(tabela: LinhaDaTabela[], f: Pick<Faixa, "minimo" | "maximo">): Cotacao {
  const de = linhaDaTabela(tabela, f.minimo);
  const ate = linhaDaTabela(tabela, f.maximo);
  if (!de || !ate) return null;
  return { mensalidadeMin: de.mensalidade, mensalidadeMax: ate.mensalidade, adesao: Math.max(de.adesao, ate.adesao) };
}

export function textoDaCotacao(c: NonNullable<Cotacao>): string {
  const mensal = c.mensalidadeMin === c.mensalidadeMax ? reais(c.mensalidadeMin) : `${reais(c.mensalidadeMin)} a ${reais(c.mensalidadeMax)}`;
  return `${mensal} por mês + adesão de ${reais(c.adesao)}`;
}

/** A chave do carro: se mudar, a FIPE é consultada de novo. */
export function chaveDoCarro(marca: string | null, modelo: string | null, ano: number | null): string | null {
  if (!modelo || !ano) return null;
  return `${sem(marca ?? "")}|${sem(modelo)}|${ano}`;
}

/** A mensagem de proposta que o consultor manda, com os números da FIPE e da tabela. */
export function propostaPronta(nome: string, carro: string, f: Pick<Faixa, "minimo" | "maximo" | "referencia">, c: NonNullable<Cotacao>): string {
  const primeiro = nome.trim().split(/\s+/)[0] ?? nome;
  return `Oi, ${primeiro}! Pela tabela FIPE de ${f.referencia}, o seu ${carro} vale ${textoDaFaixa(f)}. A proteção fica em ${textoDaCotacao(c)}. Posso te mandar o que está coberto?`;
}
