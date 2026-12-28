import { describe, expect, it } from "vitest";
import { acessoAindaVale, eContaDeDemonstracao, esquemaDadosDaPessoa, esquemaPessoaNova, esquemaTrocaDeSenha, lerFormulario } from "./pessoa";

const formulario = (campos: Record<string, string>) => {
  const dados = new FormData();
  for (const [nome, valor] of Object.entries(campos)) dados.set(nome, valor);
  return dados;
};

describe("RN-35 · Pessoas", () => {
  it("guarda o WhatsApp normalizado; vazio vira nulo", () => {
    expect(lerFormulario(esquemaDadosDaPessoa, formulario({ nome: " Ana ", whatsapp: "(16) 99876-5432" }))).toEqual({ dados: { nome: "Ana", whatsapp: "+5516998765432" } });
    expect(lerFormulario(esquemaDadosDaPessoa, formulario({ nome: "Ana", whatsapp: "" }))).toMatchObject({ dados: { whatsapp: null } });
  });
  it("o erro diz qual campo", () => {
    expect(lerFormulario(esquemaDadosDaPessoa, formulario({ nome: "Ana", whatsapp: "123" }))).toMatchObject({ campo: "whatsapp" });
    expect(lerFormulario(esquemaPessoaNova, formulario({ nome: "Ana", whatsapp: "", email: "x" }))).toMatchObject({ campo: "email" });
  });
  it("senha nova: tamanho, repetição e diferença da atual", () => {
    const trocar = (atual: string, nova: string, repetida = nova) => lerFormulario(esquemaTrocaDeSenha, formulario({ atual, nova, repetida }));
    expect(trocar("velha-123", "nova-1234")).toMatchObject({ dados: { nova: "nova-1234" } });
    expect(trocar("velha-123", "curta")).toMatchObject({ campo: "nova" });
    expect(trocar("velha-123", "nova-1234", "outra")).toMatchObject({ campo: "repetida" });
    expect(trocar("igual-123", "igual-123")).toMatchObject({ campo: "nova" });
  });
  it("reconhece as contas de demonstração", () => {
    expect(eContaDeDemonstracao("Helena.Gestora@prosa.test")).toBe(true);
    expect(eContaDeDemonstracao("bianca@prosa.test")).toBe(false);
    expect(eContaDeDemonstracao(null)).toBe(false);
  });
});

describe("RN-35: acesso aberto antes da troca de senha", () => {
  const troca = "2026-12-28T21:00:00.000Z";
  const segundos = (iso: string) => Date.parse(iso) / 1000;
  it("sem troca de senha, o acesso vale", () => {
    expect(acessoAindaVale(segundos("2026-12-01T10:00:00Z"), null)).toBe(true);
  });
  it("aberto antes da troca, não vale mais", () => {
    expect(acessoAindaVale(segundos("2026-12-28T20:59:59Z"), troca)).toBe(false);
  });
  it("aberto depois da troca (a pessoa entrou com a senha nova), vale", () => {
    expect(acessoAindaVale(segundos("2026-12-28T21:00:01Z"), troca)).toBe(true);
  });
  it("sem a hora do acesso, não vale quando houve troca", () => {
    expect(acessoAindaVale(undefined, troca)).toBe(false);
  });
});
