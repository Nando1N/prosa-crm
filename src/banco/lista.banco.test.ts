import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { lerFiltros } from "@/motor/lista-de-clientes";
import { buscarLista, type LinhaCliente, paraClienteDoDia } from "./clientes";
import type { Database } from "./tipos";

/**
 * RN-34 contra o Supabase do .env.local: npm run test:banco
 * Dois consultores temporários, com clientes só deles, apagados no fim.
 */
type Banco = SupabaseClient<Database>;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const novo = (chave: string): Banco => createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
const servidor = novo(process.env.SUPABASE_SECRET_KEY!);
const publica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const [consultorA, consultorB, anonimo] = [novo(publica), novo(publica), novo(publica)];
const sufixo = randomBytes(4).toString("hex");
const senha = randomBytes(18).toString("base64url");
const pessoas: string[] = [];
const hoje = hojeEmSaoPaulo();
const haDias = (n: number) => `${somarDias(hoje, -n)}T12:00:00-03:00`;

async function criarPessoa(nome: string, cliente: Banco) {
  const email = `lista-${nome}-${sufixo}@prosa.invalid`;
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  pessoas.push(data.user.id);
  const perfil = await servidor.from("perfis").insert({ id: data.user.id, nome: `Lista ${nome}`, papel: "consultor" });
  if (perfil.error) throw perfil.error;
  const login = await cliente.auth.signInWithPassword({ email, password: senha });
  if (login.error) throw login.error;
  return data.user.id;
}

const digitos = String(1000 + (parseInt(sufixo.slice(0, 4), 16) % 9000));
let linhas: LinhaCliente[] = [];

beforeAll(async () => {
  const a = await criarPessoa("a", consultorA);
  const b = await criarPessoa("b", consultorB);
  const ficha = (nome: string, extra: Partial<Database["public"]["Tables"]["clientes"]["Insert"]>) => ({
    consultor_id: a,
    nome,
    etapa: "conversando",
    temperatura: "morno",
    telefone: null as string | null,
    cidade: null as string | null,
    veiculo_modelo: null as string | null,
    veiculo_ano: null as number | null,
    objecoes: [] as string[],
    motivo_perda: null as string | null,
    proximo_contato_em: null as string | null,
    ultima_conversa_em: haDias(0) as string | null,
    criado_em: haDias(40),
    ...extra,
  });
  const { data, error } = await servidor
    .from("clientes")
    .insert([
      ficha("João Araújo", { cidade: "Ribeirão Preto", veiculo_modelo: "Corolla", veiculo_ano: 2022, telefone: `+55169${digitos}5432`, temperatura: "quente", proximo_contato_em: hoje }),
      ficha("Ana Lima", { etapa: "negociando", objecoes: ["acha a adesão cara"], ultima_conversa_em: haDias(2) }),
      ficha("Bruna Joana", { proximo_contato_em: somarDias(hoje, -3), ultima_conversa_em: haDias(10) }),
      ficha("Édson Reis", { etapa: "novo", temperatura: "frio", ultima_conversa_em: null, criado_em: haDias(2) }),
      ficha("Caio Dias", { etapa: "cotacao_enviada", ultima_conversa_em: haDias(3), proximo_contato_em: somarDias(hoje, 2) }),
      ficha("Duda Paz", { etapa: "conversando", ultima_conversa_em: haDias(3) }),
      ficha("Vera Fechada", { etapa: "fechado", ultima_conversa_em: haDias(30), temperatura: "quente" }),
      ficha("Paulo Perdido", { etapa: "perdido", motivo_perda: "preco", ultima_conversa_em: haDias(50) }),
      ficha("Cliente do B", { consultor_id: b }),
    ])
    .select();
  if (error) throw error;
  linhas = data;
});

afterAll(async () => {
  if (pessoas.length) await servidor.from("clientes").delete().in("consultor_id", pessoas);
  for (const id of pessoas) await servidor.auth.admin.deleteUser(id);
});

const pedir = (parametros: Record<string, string> = {}) => buscarLista(consultorA, lerFiltros(parametros));
const nomes = async (parametros: Record<string, string>) => (await pedir({ ordem: "nome", ...parametros })).clientes.map((c) => c.nome.split(" ")[0]);

describe("RN-34 · a lista de clientes no banco", () => {
  it("cada consultor só recebe os seus, e quem não entrou não recebe nada", async () => {
    expect((await pedir()).total).toBe(8);
    const doB = await buscarLista(consultorB, lerFiltros({}));
    expect(doB.clientes.map((c) => c.nome)).toEqual(["Cliente do B"]);
    expect(doB.indicadores.total).toBe(1);
    expect((await anonimo.rpc("lista_de_clientes", { p: {} })).error).not.toBeNull();
  });

  it("busca sem ligar para acento em nome, cidade, veículo e objeção, e telefone com ou sem máscara", async () => {
    for (const q of ["joao araujo", "RIBEIRAO", "corolla 2022", `(16) 9${digitos}`]) expect(await nomes({ q })).toEqual(["João"]);
    expect(await nomes({ q: "adesao cara" })).toEqual(["Ana"]);
    expect(await nomes({ q: "%" })).toEqual([]);
  });

  it("os filtros somam", async () => {
    expect(await nomes({ temperatura: "quente" })).toEqual(["João", "Vera"]);
    expect(await nomes({ temperatura: "quente", situacao: "ativos" })).toEqual(["João"]);
    expect(await nomes({ situacao: "atrasados" })).toEqual(["Bruna"]);
    expect(await nomes({ situacao: "hoje" })).toEqual(["João"]);
    expect(await nomes({ situacao: "sem_data" })).toEqual(["Ana", "Duda", "Édson"]);
    expect(await nomes({ cidade: "ribeirão preto", modelo: "corolla" })).toEqual(["João"]);
    expect(await nomes({ desde: somarDias(hoje, -5) })).toEqual(["Édson"]);
    expect(await nomes({ ate: somarDias(hoje, -5), etapa: "negociando" })).toEqual(["Ana"]);
    expect(await nomes({ parados: "7" })).toEqual(["Bruna", "Paulo", "Vera"]);
  });

  it("esfriando é a mesma regra do motor (RN-13)", async () => {
    const doMotor = linhas.filter((l) => l.nome !== "Cliente do B" && estaEsfriando(paraClienteDoDia(l), hoje)).map((l) => l.nome).sort();
    const { clientes } = await pedir();
    expect(clientes.filter((c) => c.esfriando).map((c) => c.nome).sort()).toEqual(doMotor);
    expect((await pedir({ situacao: "esfriando" })).clientes.map((c) => c.nome).sort()).toEqual(doMotor);
    expect(doMotor).toEqual(["Bruna Joana", "Édson Reis"].sort());
  });

  it("os números do topo contam a carteira inteira, com ou sem filtro", async () => {
    const { indicadores } = await pedir({ q: "ana" });
    expect(indicadores).toMatchObject({ total: 8, quentes: 1, frios: 1, semData: 3, hoje: 1, atrasados: 1, negociando: 1 });
  });

  it("cada opção conta com os outros filtros valendo, sem contar o próprio", async () => {
    const { contagem } = await pedir({ etapa: "negociando" });
    expect(contagem.etapa).toEqual({ novo: 1, conversando: 3, cotacao_enviada: 1, negociando: 1, fechado: 1, perdido: 1 });
    expect(contagem.temperatura).toEqual({ morno: 1 });
    expect(contagem.situacao).toEqual({ ativos: 1, atrasados: 0, hoje: 0, esfriando: 0, sem_data: 1 });
    expect(contagem.consultor).toEqual({ [pessoas[0]!]: 1 });
  });

  it("ordena, com os sem data e os decididos no fim", async () => {
    expect(await nomes({ ordem: "nome_za" })).toEqual(["Vera", "Paulo", "João", "Édson", "Duda", "Caio", "Bruna", "Ana"]);
    expect((await nomes({ ordem: "contato" })).slice(0, 3)).toEqual(["Bruna", "João", "Caio"]);
    expect((await nomes({ ordem: "parados" })).slice(-2)).toEqual(["Paulo", "Vera"]);
    expect((await nomes({ ordem: "etapa" }))[0]).toBe("Édson");
    expect((await nomes({ ordem: "novos" }))[0]).toBe("Édson");
    const { clientes } = await buscarLista(consultorA, { ...lerFiltros({ q: "jo" }), ordem: "busca" });
    expect(clientes.map((c) => c.nome)).toEqual(["Bruna Joana", "João Araújo"]);
  });

  it("divide em páginas sem repetir nem pular, e página que não existe vira a última", async () => {
    const paginas = await Promise.all([1, 2, 3].map((pagina) => buscarLista(consultorA, { ...lerFiltros({}), por: 3, pagina })));
    expect(paginas.map((p) => p.clientes.length)).toEqual([3, 3, 2]);
    expect(new Set(paginas.flatMap((p) => p.clientes.map((c) => c.id))).size).toBe(8);
    expect(await buscarLista(consultorA, { ...lerFiltros({}), por: 3, pagina: 9 })).toMatchObject({ pagina: 3, total: 8 });
  });
});
