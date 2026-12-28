import type { NextRequest } from "next/server";
import { buscarLista } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { csvDeClientes, lerFiltros, type LinhaDaLista } from "@/motor/lista-de-clientes";

const POR_VEZ = 5000;

/** A lista filtrada em planilha. Só o gestor leva os contatos do time para fora do app. */
export async function GET(pedido: NextRequest) {
  await exigirGestor();
  const banco = await bancoDoUsuario();
  const filtros = { ...lerFiltros(Object.fromEntries(pedido.nextUrl.searchParams)), por: POR_VEZ };
  const [pessoas, primeira] = await Promise.all([banco.from("perfis").select("id, nome"), buscarLista(banco, { ...filtros, pagina: 1 })]);
  const clientes: LinhaDaLista[] = [...primeira.clientes];
  for (let pagina = 2; clientes.length < primeira.total; pagina++) {
    const { clientes: mais } = await buscarLista(banco, { ...filtros, pagina });
    if (mais.length === 0) break;
    clientes.push(...mais);
  }
  return new Response(csvDeClientes(clientes, new Map((pessoas.data ?? []).map((p) => [p.id, p.nome]))), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="clientes-${hojeEmSaoPaulo()}.csv"`,
      "cache-control": "no-store",
    },
  });
}
