import { describe, expect, it } from "vitest";
import { type ClienteDaLista, contarFiltros, enderecoDaLista, lerFiltros, listarClientes, POR_PAGINA } from "./lista-de-clientes";

const HOJE = "2026-12-28";
const cliente = (p: Partial<ClienteDaLista> & { id: string }): ClienteDaLista => ({
  nome: p.id,
  consultorId: "a",
  etapa: "conversando",
  temperatura: "morno",
  proximoPasso: null,
  proximoContatoEm: null,
  ultimaConversaEm: `${HOJE}T09:00:00-03:00`,
  criadoEm: "2026-12-01T09:00:00-03:00",
  atualizadoEm: `${HOJE}T09:00:00-03:00`,
  telefone: null,
  cidade: null,
  veiculo: "",
  objecoes: [],
  ...p,
});
const ids = (todos: ClienteDaLista[], parametros: Record<string, string>) => listarClientes(todos, lerFiltros(parametros), HOJE).clientes.map((c) => c.id);

describe("RN-34 · Lista de clientes", () => {
  const joao = cliente({ id: "joao", nome: "João Araújo", cidade: "Ribeirão Preto", veiculo: "Corolla 2022", telefone: "5516998765432", temperatura: "quente" });
  const ana = cliente({ id: "ana", nome: "Ana Lima", objecoes: ["acha a adesão cara"], etapa: "negociando", consultorId: "b" });

  it("cada opção conta com os outros filtros valendo, sem contar o próprio", () => {
    const contagem = contarFiltros([joao, ana], lerFiltros({ etapa: "negociando" }), HOJE);
    expect(contagem.etapa).toEqual({ conversando: 1, negociando: 1 });
    expect(contagem.temperatura).toEqual({ morno: 1 });
    expect(contagem.consultor).toEqual({ b: 1 });
    expect(contagem.situacao).toEqual({ sem_data: 1 });
  });

  it("busca sem ligar para acento em nome, cidade, veículo e objeção", () => {
    for (const q of ["joao", "RIBEIRAO", "corolla 2022"]) expect(ids([joao, ana], { q })).toEqual(["joao"]);
    expect(ids([joao, ana], { q: "adesao cara" })).toEqual(["ana"]);
  });
  it("busca telefone com ou sem máscara, a partir de 4 dígitos", () => {
    expect(ids([joao, ana], { q: "(16) 99876" })).toEqual(["joao"]);
    expect(ids([joao, ana], { q: "998" })).toEqual([]);
  });
  it("soma os filtros", () => {
    expect(ids([joao, ana], { temperatura: "quente" })).toEqual(["joao"]);
    expect(ids([joao, ana], { etapa: "negociando", consultor: "b" })).toEqual(["ana"]);
    expect(ids([joao, ana], { etapa: "negociando", consultor: "a" })).toEqual([]);
  });
  it("situação olha só quem está ativo", () => {
    const lista = [
      cliente({ id: "atrasado", proximoContatoEm: "2026-12-27" }),
      cliente({ id: "hoje", proximoContatoEm: HOJE }),
      cliente({ id: "sem" }),
      cliente({ id: "frio", ultimaConversaEm: "2026-12-10T09:00:00-03:00", proximoContatoEm: "2026-12-11" }),
      cliente({ id: "vendido", etapa: "fechado", proximoContatoEm: "2026-12-01" }),
    ];
    expect(ids(lista, { situacao: "atrasados", ordem: "nome" })).toEqual(["atrasado", "frio"]);
    expect(ids(lista, { situacao: "hoje" })).toEqual(["hoje"]);
    expect(ids(lista, { situacao: "esfriando" })).toEqual(["frio"]);
    expect(ids(lista, { situacao: "sem_data" })).toEqual(["sem"]);
  });
  it("ordena por contato com os sem data no fim, e por parados com os decididos no fim", () => {
    const lista = [
      cliente({ id: "sem" }),
      cliente({ id: "depois", proximoContatoEm: "2026-12-30" }),
      cliente({ id: "antes", proximoContatoEm: "2026-12-28" }),
      cliente({ id: "velho", etapa: "perdido", ultimaConversaEm: "2026-11-01T09:00:00-03:00", proximoContatoEm: "2026-12-31" }),
    ];
    expect(ids(lista, { ordem: "contato" })).toEqual(["antes", "depois", "velho", "sem"]);
    expect(ids(lista, { ordem: "parados" }).at(-1)).toBe("velho");
  });
  it("divide em páginas; página que não existe vira a última", () => {
    const muitos = Array.from({ length: POR_PAGINA + 1 }, (_, i) => cliente({ id: `c${i}` }));
    expect(listarClientes(muitos, lerFiltros({ pagina: "9" }), HOJE)).toMatchObject({ total: 26, pagina: 2, paginas: 2 });
    expect(ids(muitos, { pagina: "2" })).toHaveLength(1);
  });
  it("filtro inventado vira sem filtro, e o endereço só leva o que mudou", () => {
    const f = lerFiltros({ etapa: "x", situacao: "y", pagina: "-1", ordem: "z" });
    expect(f).toEqual({ q: "", etapa: "", temperatura: "", situacao: "", consultor: "", ordem: "recentes", pagina: 1 });
    expect(enderecoDaLista(f)).toBe("/clientes");
    expect(enderecoDaLista({ ...f, q: "zé", pagina: 2 })).toBe("/clientes?q=z%C3%A9&pagina=2");
  });
});
