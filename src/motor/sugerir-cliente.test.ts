import { describe, expect, it } from "vitest";
import { sugerirCliente } from "./sugerir-cliente";

const clientes = [
  { id: "a", nome: "Marcos Lima", telefone: "+5511912345678" },
  { id: "b", nome: "Juliana Prado", telefone: null },
  { id: "c", nome: "Juliana Alves", telefone: null },
  { id: "d", nome: "João Antônio Ribeiro", telefone: "+5519998887777" },
];

describe("sugerirCliente", () => {
  it("acha pelo número quando o contato não está salvo no celular", () => {
    expect(sugerirCliente(["+55 11 91234-5678", "Rafael"], "Rafael", clientes)).toEqual({ tipo: "existente", clienteId: "a", por: "telefone" });
  });

  it("acha pelo nome igual, sem ligar para acento e maiúscula", () => {
    expect(sugerirCliente(["Rafael", "joao antonio ribeiro"], "Rafael", clientes)).toEqual({ tipo: "existente", clienteId: "d", por: "nome" });
  });

  it("acha quando o nome do contato é parte do nome da ficha", () => {
    expect(sugerirCliente(["João Ribeiro", "Rafael"], "Rafael", clientes)).toMatchObject({ clienteId: "d" });
  });

  it("acha pelo primeiro nome quando só um cliente tem esse nome", () => {
    expect(sugerirCliente(["Marcos", "Rafael"], "Rafael", clientes)).toMatchObject({ clienteId: "a" });
  });

  it("não adivinha quando dois clientes têm o mesmo primeiro nome", () => {
    expect(sugerirCliente(["Juliana", "Rafael"], "Rafael", clientes)).toEqual({ tipo: "novo", nome: "Juliana", telefone: null });
  });

  it("mas desempata com o sobrenome", () => {
    expect(sugerirCliente(["Juliana Alves", "Rafael"], "Rafael", clientes)).toMatchObject({ clienteId: "c" });
  });

  it("sobrenome diferente não é o mesmo cliente", () => {
    expect(sugerirCliente(["Marcos Pereira", "Rafael"], "Rafael", clientes)).toEqual({ tipo: "novo", nome: "Marcos Pereira", telefone: null });
  });

  it("ficha salva só com o primeiro nome bate com o nome completo da conversa", () => {
    expect(sugerirCliente(["Paula Mendes", "Rafael"], "Rafael", [{ id: "p", nome: "Paula", telefone: null }])).toMatchObject({ clienteId: "p" });
  });

  it("sugere cliente novo com o nome ou o número de quem falou", () => {
    expect(sugerirCliente(["Paula Mendes", "Rafael"], "Rafael", clientes)).toEqual({ tipo: "novo", nome: "Paula Mendes", telefone: null });
    expect(sugerirCliente(["+55 21 99876-5432", "Rafael"], "Rafael", clientes)).toEqual({ tipo: "novo", nome: "", telefone: "+5521998765432" });
  });

  it("nunca sugere o próprio consultor", () => {
    expect(sugerirCliente(["Rafael"], "Rafael", [{ id: "x", nome: "Rafael Souza", telefone: null }])).toBeNull();
  });
});
