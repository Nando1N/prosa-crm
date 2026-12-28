import { describe, expect, it } from "vitest";
import { eContaDeDemonstracao, esquemaDadosDaPessoa, esquemaPessoaNova, esquemaTrocaDeSenha, lerFormulario } from "./pessoa";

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
