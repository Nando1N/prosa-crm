import Link from "next/link";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { paraClienteDoDia } from "@/banco/clientes";
import { estaEsfriando } from "@/motor/esfriando";
import { ETAPAS, type Etapa, ROTULO_ETAPA, ROTULO_TEMPERATURA, type Temperatura } from "@/motor/funil";
import { formatarTelefone } from "@/motor/telefone";

export const metadata = { title: "Clientes · Prosa" };

export default async function Clientes({ searchParams }: PageProps<"/clientes">) {
  const perfil = await exigirPerfil();
  const parametros = await searchParams;
  const busca = typeof parametros.q === "string" ? parametros.q.trim().slice(0, 60) : "";
  const etapa = typeof parametros.etapa === "string" && (ETAPAS as readonly string[]).includes(parametros.etapa) ? (parametros.etapa as Etapa) : "";

  const gestor = perfil.papel === "gestor";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const consultor = gestor && typeof parametros.consultor === "string" && UUID.test(parametros.consultor) ? parametros.consultor : "";

  const banco = await bancoDoUsuario();
  const { data: pessoas } = gestor ? await banco.from("perfis").select("id, nome, ativo").order("nome") : { data: [] };
  let consulta = banco
    .from("clientes")
    .select("*, consultor:perfis!clientes_consultor_id_fkey(nome)")
    .order("atualizado_em", { ascending: false })
    .limit(200);
  if (etapa) consulta = consulta.eq("etapa", etapa);
  if (consultor) consulta = consulta.eq("consultor_id", consultor);
  if (busca) {
    // Busca por nome, cidade, modelo ou telefone. Vírgula e parênteses quebrariam o filtro, então saem.
    const termo = busca.replace(/[,()%*]/g, " ").trim();
    const digitos = termo.replace(/\D/g, "");
    const filtros = [`nome.ilike.%${termo}%`, `cidade.ilike.%${termo}%`, `veiculo_modelo.ilike.%${termo}%`];
    if (digitos.length >= 4) filtros.push(`telefone.ilike.%${digitos}%`);
    consulta = consulta.or(filtros.join(","));
  }
  const { data, error } = await consulta;
  if (error) throw new Error("Não foi possível carregar os clientes.");
  const clientes = data ?? [];
  const hoje = hojeEmSaoPaulo();

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <h1>Clientes</h1>
          <p className="suave">{gestor ? "Todos os clientes do time." : "Os seus clientes."}</p>
        </div>
        <Link className="botao" href="/clientes/novo">
          Novo cliente
        </Link>
      </header>

      <form className="filtros cartao" role="search">
        <label className="campo">
          <span>Buscar</span>
          <input name="q" type="search" defaultValue={busca} placeholder="Nome, cidade, modelo ou telefone" />
        </label>
        <label className="campo">
          <span>Etapa</span>
          <select name="etapa" defaultValue={etapa}>
            <option value="">Todas</option>
            {ETAPAS.map((e) => (
              <option key={e} value={e}>
                {ROTULO_ETAPA[e]}
              </option>
            ))}
          </select>
        </label>
        {gestor && (
          <label className="campo">
            <span>Consultor</span>
            <select name="consultor" defaultValue={consultor}>
              <option value="">Todos</option>
              {(pessoas ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.ativo ? "" : " (desativado)"}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="acoes">
          <button className="botao claro">Filtrar</button>
          {(busca || etapa || consultor) && (
            <Link className="botao claro" href="/clientes">
              Limpar
            </Link>
          )}
        </div>
      </form>

      <p className="suave" role="status">
        {clientes.length === 0 ? "Nenhum cliente encontrado." : clientes.length === 1 ? "1 cliente" : `${clientes.length} clientes`}
      </p>

      <ul className="lista-clientes">
        {clientes.map((c) => {
          const esfriando = estaEsfriando(paraClienteDoDia(c), hoje);
          const veiculo = [c.veiculo_modelo, c.veiculo_ano].filter(Boolean).join(" ");
          return (
            <li key={c.id}>
              <Link href={`/clientes/${c.id}`} className="cartao cliente-linha">
                <div>
                  <strong>{c.nome}</strong>
                  <p className="suave">
                    {[veiculo, c.cidade, c.telefone && formatarTelefone(c.telefone)].filter(Boolean).join(" · ") || "Sem dados ainda"}
                  </p>
                  {gestor && c.consultor && <p className="suave">Consultor: {c.consultor.nome}</p>}
                </div>
                <div className="etiquetas">
                  {esfriando && <span className="etiqueta esfriando">Esfriando</span>}
                  <span className={`etiqueta temperatura-${c.temperatura}`}>{ROTULO_TEMPERATURA[c.temperatura as Temperatura]}</span>
                  <span className={`etiqueta etapa-${c.etapa}`}>{ROTULO_ETAPA[c.etapa as Etapa]}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
