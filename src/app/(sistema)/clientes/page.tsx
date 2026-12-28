import Link from "next/link";
import { carregarLista } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { Avatar, Cabecalho, EtiquetaDaEtapa, EtiquetaDaTemperatura } from "@/componentes/base";
import { FiltrosDeClientes } from "@/componentes/filtros-de-clientes";
import { Paginacao } from "@/componentes/paginacao";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { contarFiltros, enderecoDaLista, lerFiltros, listarClientes } from "@/motor/lista-de-clientes";
import { formatarTelefone } from "@/motor/telefone";

export const metadata = { title: "Clientes · Prosa" };

/** RN-34: a carteira. O consultor vê a dele; o gestor, a do time. */
export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const [perfil, parametros, banco] = await Promise.all([exigirPerfil(), searchParams, bancoDoUsuario()]);
  const gestor = perfil.papel === "gestor";
  const [todos, pessoas] = await Promise.all([carregarLista(banco), gestor ? banco.from("perfis").select("id, nome").order("nome") : null]);

  const hoje = hojeEmSaoPaulo();
  const filtros = lerFiltros(parametros);
  const { clientes, total, pagina, paginas } = listarClientes(todos, filtros, hoje);
  const nomes = new Map((pessoas?.data ?? []).map((p) => [p.id, p.nome]));

  return (
    <div className="pagina">
      <Cabecalho
        titulo="Clientes"
        apoio={gestor ? "Todos os clientes do time." : "Os seus clientes."}
        acao={
          <Link className="botao" href="/clientes/novo">
            Novo cliente
          </Link>
        }
      />
      <FiltrosDeClientes filtros={filtros} pessoas={pessoas?.data ?? []} total={total} contagem={contarFiltros(todos, filtros, hoje)} />
      {total === 0 ? (
        <div className="cartao vazio">
          <p>{todos.length === 0 ? "Nenhum cliente ainda. Traga uma conversa ou cadastre o primeiro." : "Nenhum cliente com esses filtros."}</p>
          <Link className="botao claro" href={todos.length === 0 ? "/clientes/novo" : "/clientes"}>
            {todos.length === 0 ? "Cadastrar cliente" : "Ver todos"}
          </Link>
        </div>
      ) : (
        <ul className="lista-clientes">
          {clientes.map((c) => (
            <li key={c.id}>
              <Link href={`/clientes/${c.id}`} className="cartao cliente-linha">
                <Avatar nome={c.nome} />
                <div className="cliente-corpo">
                  <div className="cliente-dados">
                    <strong>{c.nome}</strong>
                    <p className="suave">{[c.veiculo, c.cidade].filter(Boolean).join(" · ") || (c.telefone ? "" : "Sem dados ainda")}
                      {c.telefone && (
                        <>
                          {(c.veiculo || c.cidade) && " · "}
                          <span className="telefone">{formatarTelefone(c.telefone)}</span>
                        </>
                      )}</p>
                    {gestor && <p className="suave">com {nomes.get(c.consultorId)}</p>}
                  </div>
                  <div className="etiquetas">
                    {estaEsfriando(c, hoje) && <span className="etiqueta esfriando">Esfriando</span>}
                    <EtiquetaDaTemperatura temperatura={c.temperatura} />
                    <EtiquetaDaEtapa etapa={c.etapa} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Paginacao pagina={pagina} paginas={paginas} endereco={(p) => enderecoDaLista({ ...filtros, pagina: p })} />
    </div>
  );
}
