import { describe, expect, it } from "vitest";
import { buscaDaPergunta, type ClienteDaBusca, foraDoCrm, responderBusca, semSentido } from "./busca-na-carteira";
import { entenderPorRegra } from "./pergunta";

const conhecidos = { cidades: ["Santos", "São Paulo", "Guarujá"], veiculos: ["Onix", "Corolla", "HB20", "Toyota"] };
const cliente = (c: Partial<ClienteDaBusca> & { id: string; nome: string }): ClienteDaBusca => ({
  etapa: "conversando",
  temperatura: "morno",
  cidade: "Santos",
  uf: "SP",
  veiculoMarca: null,
  veiculoModelo: null,
  veiculoAno: null,
  fipeMaximo: null,
  objecoes: [],
  criadoEm: "2026-12-01T12:00:00Z",
  ultimaConversaEm: null,
  consultor: "Bianca Rocha",
  ...c,
});
const carteira = [
  cliente({ id: "1", nome: "Ana", veiculoModelo: "Corolla", veiculoMarca: "Toyota", veiculoAno: 2022, fipeMaximo: 150000, temperatura: "quente" }),
  cliente({ id: "2", nome: "Bruno", veiculoModelo: "Onix", veiculoAno: 2020, fipeMaximo: 70000, cidade: "Guarujá" }),
  cliente({ id: "3", nome: "Carla", veiculoModelo: "HB20", veiculoAno: 2021, fipeMaximo: 75000, temperatura: "quente", objecoes: ["preco"] }),
  cliente({ id: "4", nome: "Davi", veiculoModelo: "Corolla", fipeMaximo: 999999, etapa: "fechado" }),
];
const hoje = "2026-12-28";

describe("busca na carteira (RN-38)", () => {
  it("'quem é o cliente mais caro' não é ranking, é busca de um cliente", () => {
    expect(entenderPorRegra("Quem é o cliente mais caro")?.consulta).not.toBe("ranking");
    const b = buscaDaPergunta("Quem é o cliente mais caro", conhecidos);
    expect(b).toMatchObject({ ordem: "fipe_desc", um: true });
    const r = responderBusca(b!, carteira, "gestor", hoje);
    // O fechado (Davi) não entra: mais caro é de quem ainda está em negociação.
    expect(r.texto).toContain("Ana");
    expect(r.texto).not.toContain("Davi");
    expect(r.links).toEqual([{ rotulo: "Ana", href: "/clientes/1" }]);
  });

  it("o ranking continua para quem vendeu mais", () => {
    expect(entenderPorRegra("quem vendeu mais esse mês?")?.consulta).toBe("ranking");
    expect(entenderPorRegra("qual consultor fechou mais")?.consulta).toBe("ranking");
    expect(entenderPorRegra("melhor vendedor")?.consulta).toBe("ranking");
    expect(entenderPorRegra("quem vendeu mais clientes")?.consulta).toBe("ranking");
  });

  it("filtra por cidade, veículo, ano, temperatura e objeção", () => {
    expect(responderBusca(buscaDaPergunta("clientes do Guarujá", conhecidos)!, carteira, "consultor", hoje).texto).toMatch(/^1 cliente de Guarujá em negociação na sua carteira/);
    expect(responderBusca(buscaDaPergunta("quem tem Corolla?", conhecidos)!, carteira, "gestor", hoje).texto).toMatch(/^1 cliente com Corolla em negociação no time/);
    expect(responderBusca(buscaDaPergunta("quais clientes quentes?", conhecidos)!, carteira, "gestor", hoje).links.map((l) => l.rotulo)).toEqual(["Ana", "Carla"]);
    expect(responderBusca(buscaDaPergunta("clientes com carro 2020", conhecidos)!, carteira, "gestor", hoje).links.map((l) => l.rotulo)).toEqual(["Bruno"]);
    expect(responderBusca(buscaDaPergunta("quais clientes acham caro?", conhecidos)!, carteira, "gestor", hoje).links.map((l) => l.rotulo)).toEqual(["Carla"]);
  });

  it("os mais baratos em ordem e o vazio explicado", () => {
    const r = responderBusca(buscaDaPergunta("quais os clientes mais baratos", conhecidos)!, carteira, "gestor", hoje);
    expect(r.links.map((l) => l.rotulo)).toEqual(["Bruno", "Carla", "Ana"]);
    expect(responderBusca(buscaDaPergunta("quais clientes frios de Santos", conhecidos)!, carteira, "consultor", hoje).texto).toBe("Não achei clientes frios de Santos em negociação na sua carteira.");
  });

  it("número de clientes sem pedir lista fica com as perguntas de número", () => {
    expect(responderBusca(buscaDaPergunta("quantos clientes quentes temos?", conhecidos)!, carteira, "gestor", hoje).texto).toBe("2 clientes quentes em negociação no time.");
    expect(buscaDaPergunta("quantos clientes temos?", conhecidos)).toBeNull();
    expect(buscaDaPergunta("quantos perdidos esse mês", conhecidos)).toBeNull();
  });

  it("fora do CRM e sem sentido não gastam a IA", () => {
    expect(foraDoCrm("vai chover amanhã?")).toBe(true);
    expect(foraDoCrm("me conta uma piada")).toBe(true);
    expect(foraDoCrm("escreve um código em python")).toBe(true);
    expect(foraDoCrm("quanto é 2+2")).toBe(true);
    expect(foraDoCrm("como está o Roberto?")).toBe(false);
    expect(semSentido("???")).toBe(true);
    expect(semSentido("k")).toBe(true);
    expect(semSentido("metas")).toBe(false);
  });
});
