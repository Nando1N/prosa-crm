import { exigirGestor } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { BotaoDeAcao } from "@/componentes/botao-de-acao";
import { CriarPessoa } from "@/componentes/criar-pessoa";
import { formatarTelefone } from "@/motor/telefone";
import { criarConsultor, mudarAcesso } from "./acoes";

export const metadata = { title: "Pessoas · Prosa" };

/** RN-03: o gestor cria e desativa acessos. Desativado perde o acesso na hora. */
export default async function Pessoas() {
  const gestor = await exigirGestor();
  const banco = await bancoDoUsuario();
  const [{ data: pessoas }, { data: clientes }] = await Promise.all([
    banco.from("perfis").select("id, nome, papel, whatsapp, ativo, criado_em").order("ativo", { ascending: false }).order("nome"),
    banco.from("clientes").select("consultor_id").in("etapa", ["novo", "conversando", "cotacao_enviada", "negociando"]),
  ]);
  const ativosPor = new Map<string, number>();
  for (const c of clientes ?? []) ativosPor.set(c.consultor_id, (ativosPor.get(c.consultor_id) ?? 0) + 1);

  return (
    <div className="pagina estreita">
      <header className="cabecalho">
        <div>
          <h1>Pessoas</h1>
          <p className="suave">Quem tem acesso ao Prosa.</p>
        </div>
      </header>

      <section className="cartao" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Time</h2>
        <ul className="lista-mudancas">
          {(pessoas ?? []).map((p) => (
            <li key={p.id} className="pessoa">
              <div>
                <strong>{p.nome}</strong> <span className="etiqueta">{p.papel === "gestor" ? "Gestor" : "Consultor"}</span>{" "}
                {!p.ativo && <span className="etiqueta alerta-etiqueta">Desativado</span>}
                <p className="suave">
                  {p.whatsapp ? formatarTelefone(p.whatsapp) : "Sem WhatsApp"} · {ativosPor.get(p.id) ?? 0} clientes ativos
                </p>
              </div>
              {p.id !== gestor.id &&
                (p.ativo ? (
                  <BotaoDeAcao
                    acao={mudarAcesso.bind(null, p.id, false)}
                    rotulo="Desativar"
                    classe="perigo"
                    confirmar={`Desativar ${p.nome}? O acesso é cortado na hora. Os clientes continuam no sistema para você passar a outro consultor.`}
                  />
                ) : (
                  <BotaoDeAcao acao={mudarAcesso.bind(null, p.id, true)} rotulo="Reativar" />
                ))}
            </li>
          ))}
        </ul>
      </section>

      <section className="cartao" aria-labelledby="titulo-novo">
        <h2 id="titulo-novo">Novo consultor</h2>
        <CriarPessoa acao={criarConsultor} />
      </section>
    </div>
  );
}
