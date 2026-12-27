import { normalizarTelefone } from "./telefone";

/**
 * De quem é esta conversa? O consultor cola a conversa sem abrir a ficha antes,
 * e o Prosa sugere o cliente pelo nome ou pelo número que aparece como autor.
 * É só uma sugestão: a pessoa confirma ou troca antes de salvar.
 */

export type ClienteParaSugerir = { id: string; nome: string; telefone: string | null };

export type Sugestao =
  | { tipo: "existente"; clienteId: string; por: "telefone" | "nome" }
  | { tipo: "novo"; nome: string; telefone: string | null };

function palavras(nome: string): string[] {
  return nome
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Quão bem o autor da conversa bate com o nome da ficha:
 * 3 igual; 2 todas as palavras do autor estão na ficha; 1 a ficha é parte do
 * nome do autor, ou o autor é só um primeiro nome igual. Sobrenome diferente
 * ("Juliana Prado" e "Juliana Costa") não bate.
 */
function nota(autor: string, cliente: string): number {
  const a = palavras(autor);
  const c = palavras(cliente);
  if (a.length === 0 || c.length === 0) return 0;
  if (a.join(" ") === c.join(" ")) return 3;
  if (a.length > 1 && a.every((p) => c.includes(p))) return 2;
  if (c.every((p) => a.includes(p))) return 1;
  if (a.length === 1 && a[0] === c[0]) return 1;
  return 0;
}

/**
 * @param autores quem aparece na conversa
 * @param consultor o autor marcado como o consultor ("" se não se sabe)
 */
export function sugerirCliente(autores: string[], consultor: string, clientes: ClienteParaSugerir[]): Sugestao | null {
  const doCliente = autores.filter((a) => a !== consultor);
  if (doCliente.length === 0) return null;

  // O número como autor (contato não salvo) é a pista mais forte.
  for (const autor of doCliente) {
    const telefone = normalizarTelefone(autor);
    if (!telefone) continue;
    const achado = clientes.find((c) => c.telefone === telefone);
    if (achado) return { tipo: "existente", clienteId: achado.id, por: "telefone" };
  }

  let melhor: { id: string; nota: number } | null = null;
  let empate = false;
  for (const autor of doCliente) {
    for (const c of clientes) {
      const n = nota(autor, c.nome);
      if (n === 0) continue;
      if (!melhor || n > melhor.nota) {
        melhor = { id: c.id, nota: n };
        empate = false;
      } else if (n === melhor.nota && c.id !== melhor.id) {
        empate = true;
      }
    }
  }
  // Dois clientes com o mesmo primeiro nome: melhor não adivinhar.
  if (melhor && !(empate && melhor.nota === 1)) return { tipo: "existente", clienteId: melhor.id, por: "nome" };

  const autor = doCliente[0]!;
  const telefone = normalizarTelefone(autor);
  return { tipo: "novo", nome: telefone ? "" : autor.slice(0, 80), telefone };
}
