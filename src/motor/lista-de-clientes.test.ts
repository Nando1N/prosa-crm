import { describe, expect, it } from "vitest";
import {
  csvDeClientes,
  digitosDoTelefone,
  dizerPassado,
  dizerRetorno,
  enderecoDaLista,
  faixaDaPagina,
  filtrosAvancados,
  INDICADORES,
  indicadorAceso,
  lerFiltros,
  type LinhaDaLista,
  temFiltro,
} from "./lista-de-clientes";

const HOJE = "2026-12-28";
const linha = (p: Partial<LinhaDaLista>): LinhaDaLista => ({
  id: "1",
  nome: "Ana Lima",
  telefone: null,
  cidade: null,
  uf: null,
  marca: null,
  modelo: null,
  ano: null,
  etapa: "conversando",
  temperatura: "morno",
  consultorId: "a",
  proximoPasso: null,
  proximoContatoEm: null,
  proximoContatoHora: null,
  placa: null,
  marcadores: [],
  ultimaConversaEm: null,
  criadoEm: "2026-12-01T09:00:00-03:00",
  esfriando: false,
  ...p,
});

describe("RN-34 · Lista de clientes: o pedido", () => {
  it("filtro inventado vira sem filtro, e o endereço só leva o que mudou", () => {
    const f = lerFiltros({ etapa: "x", situacao: "y", pagina: "-1", ordem: "z", por: "7", parados: "4", desde: "2026-13-01" });
    expect(f).toEqual({ q: "", etapa: "", temperatura: "", situacao: "", consultor: "", marcador: "", cidade: "", modelo: "", desde: "", ate: "", parados: 0, ordem: "recentes", pagina: 1, por: 25 });
    expect(enderecoDaLista(f)).toBe("/clientes");
    expect(temFiltro(f)).toBe(false);
  });

  it("o endereço vai e volta sem perder nada", () => {
    const f = lerFiltros({ q: "zé", etapa: "novo", marcador: "m1", cidade: "Santos", modelo: "Onix", desde: "2026-12-01", ate: HOJE, parados: "7", ordem: "nome_za", por: "50", pagina: "2" });
    const volta = Object.fromEntries(new URL(enderecoDaLista(f), "https://x.y").searchParams);
    expect(lerFiltros(volta)).toEqual(f);
  });

  it("telefone vale com ou sem máscara, a partir de 4 dígitos e sem letras", () => {
    expect(digitosDoTelefone("(16) 99876")).toBe("1699876");
    expect(digitosDoTelefone("998")).toBe("");
    expect(digitosDoTelefone("corolla 2022")).toBe("");
  });

  it("cada filtro da gaveta diz o que é e como tirar", () => {
    const f = lerFiltros({ cidade: "Santos", desde: "2026-12-01", parados: "7" });
    expect(filtrosAvancados(f).map((x) => x.rotulo)).toEqual(["Santos", "Cadastro desde 01/12/2026", "Parado há 7 dias ou mais"]);
    expect(filtrosAvancados({ ...f, ...filtrosAvancados(f)[1]!.tirar })).toHaveLength(2);
  });

  it("o número do topo acende quando a lista mostra exatamente o que ele conta", () => {
    for (const { id, filtro } of INDICADORES) expect(indicadorAceso({ ...lerFiltros({}), ...filtro })).toBe(id);
    expect(indicadorAceso(lerFiltros({ temperatura: "quente" }))).toBeUndefined();
    expect(indicadorAceso(lerFiltros({ q: "ana" }))).toBeUndefined();
  });
});

describe("RN-34 · Lista de clientes: como se lê", () => {
  it("diz a posição na lista", () => {
    expect(faixaDaPagina(1, 25, 102)).toBe("1–25 de 102");
    expect(faixaDaPagina(5, 25, 102)).toBe("101–102 de 102");
    expect(faixaDaPagina(1, 25, 0)).toBe("0 de 0");
  });

  it("diz datas em palavras", () => {
    expect(dizerPassado("2026-12-28T09:00:00-03:00", HOJE)).toBe("Hoje");
    expect(dizerPassado("2026-12-27T23:30:00-03:00", HOJE)).toBe("Ontem");
    expect(dizerPassado("2026-12-20T09:00:00-03:00", HOJE)).toBe("Há 8 dias");
    expect(dizerRetorno("2026-12-27", HOJE)).toEqual({ texto: "Atrasado há 1 dia", tom: "atrasado" });
    expect(dizerRetorno(HOJE, HOJE).tom).toBe("hoje");
    expect(dizerRetorno("2026-12-29", HOJE).texto).toBe("Amanhã");
    expect(dizerRetorno("2026-12-31", HOJE).texto).toBe("Em 3 dias");
    expect(dizerRetorno("2027-01-10", HOJE).texto).toBe("10/01/2027");
  });

  it("a planilha preserva acento, separa por ponto e vírgula e não executa fórmula", () => {
    const csv = csvDeClientes([linha({ nome: "=SOMA(1;2)", cidade: 'São "Zé"', proximoContatoEm: "2026-12-30", proximoContatoHora: "14:30", placa: "BRA2E19", marcadores: [{ id: "m", nome: "Frota", cor: "roxo" }] })], new Map([["a", "Rafael"]]));
    expect(csv.startsWith("\uFEFFNome;WhatsApp;")).toBe(true);
    const dados = csv.split("\r\n")[1]!;
    expect(dados.startsWith(`"'=SOMA(1;2)";;"São ""Zé""";`)).toBe(true);
    expect(dados).toContain("Rafael");
    expect(dados).toContain("30/12/2026;14:30");
    expect(dados).toContain("BRA2E19;Frota");
  });
});
