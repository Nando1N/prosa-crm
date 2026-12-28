import "server-only";

const TAMANHO = 1000;
type Resposta<T> = { data: T[] | null; error: { message: string } | null };

/** O Supabase devolve no máximo 1.000 linhas por pedido, sem avisar. Aqui a busca segue até o fim. */
export async function emPaginas<T>(buscar: (de: number, ate: number) => PromiseLike<Resposta<T>>): Promise<T[]> {
  const tudo: T[] = [];
  for (let de = 0; ; de += TAMANHO) {
    const { data, error } = await buscar(de, de + TAMANHO - 1);
    if (error) throw new Error(`Não foi possível carregar os dados: ${error.message}`);
    tudo.push(...(data ?? []));
    if ((data?.length ?? 0) < TAMANHO) return tudo;
  }
}
