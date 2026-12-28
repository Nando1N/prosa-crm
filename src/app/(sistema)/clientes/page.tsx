import { Download, SearchX, Users } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { buscarLista } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { FiltrosDeClientes } from "@/componentes/filtros-de-clientes";
import { NumerosDaCarteira } from "@/componentes/indicadores";
import { Paginacao } from "@/componentes/paginacao";
import { EscolherVisao, TabelaDeClientes } from "@/componentes/tabela-de-clientes";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { enderecoDaLista, lerFiltros } from "@/motor/lista-de-clientes";
import type { Marcador } from "@/motor/marcadores";

export const metadata = { title: "Clientes · Prosa" };

/** RN-34: a carteira. O consultor vê a dele; o gestor, a do time. */
export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const [perfil, parametros, banco, biscoitos] = await Promise.all([exigirPerfil(), searchParams, bancoDoUsuario(), cookies()]);
  const gestor = perfil.papel === "gestor";
  const filtros = lerFiltros(parametros);
  const [resposta, marcadores, time] = await Promise.all([
    buscarLista(banco, filtros),
    banco.from("marcadores").select("id, nome, cor").order("nome"),
    gestor ? banco.from("perfis").select("id, nome, papel, ativo").order("nome") : null,
  ]);
  const { clientes, total, pagina, indicadores } = resposta;
  const pessoas = time?.data ?? [];
  const visao = biscoitos.get("visao-clientes")?.value === "cartoes" ? "cartoes" : "tabela";
  const semNenhum = indicadores.total === 0;

  return (
    <div className="pagina">
      <Cabecalho
        titulo="Clientes"
        apoio={gestor ? "Todos os clientes do time." : "Os seus clientes."}
        acao={
          <div className="acoes">
            {gestor && total > 0 && (
              <a className="botao claro" href={enderecoDaLista({ ...filtros, pagina: 1 }, "/clientes/exportar")} download>
                <Download className="icone" aria-hidden />
                Exportar
              </a>
            )}
            <Link className="botao" href="/clientes/novo">
              Novo cliente
            </Link>
          </div>
        }
      />
      {semNenhum ? (
        <div className="cartao vazio">
          <Users className="icone" aria-hidden />
          <p>Nenhum cliente ainda. Traga uma conversa ou cadastre o primeiro.</p>
          <Link className="botao" href="/clientes/novo">
            Cadastrar cliente
          </Link>
        </div>
      ) : (
        <>
          <NumerosDaCarteira numeros={indicadores} filtros={filtros} />
          <FiltrosDeClientes filtros={filtros} pessoas={pessoas} marcadores={(marcadores.data ?? []) as Marcador[]} resposta={resposta}>
            <EscolherVisao visao={visao} />
          </FiltrosDeClientes>
          {total === 0 ? (
            <div className="cartao vazio">
              <SearchX className="icone" aria-hidden />
              <p>{filtros.q ? `Nada com “${filtros.q}” e esses filtros.` : "Nenhum cliente com esses filtros."}</p>
              <Link className="botao claro" href="/clientes">
                Ver todos
              </Link>
            </div>
          ) : (
            <TabelaDeClientes
              clientes={clientes}
              filtros={filtros}
              total={total}
              hoje={hojeEmSaoPaulo()}
              visao={visao}
              consultores={gestor ? Object.fromEntries(pessoas.map((p) => [p.id, p.nome])) : undefined}
              destinos={pessoas.filter((p) => p.ativo && p.papel === "consultor").map(({ id, nome }) => ({ id, nome }))}
            />
          )}
          <Paginacao filtros={filtros} pagina={pagina} total={total} />
        </>
      )}
    </div>
  );
}
