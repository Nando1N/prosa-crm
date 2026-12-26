import Link from "next/link";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { ETAPAS, ROTULO_ETAPA, ROTULO_TEMPERATURA } from "@/motor/funil";

export const metadata = { title: "Funil · Prosa" };

/** RN-05: as seis etapas em colunas. Fechados e perdidos mostram só os últimos 30 dias. */
export default async function Funil() {
  const perfil = await exigirPerfil();
  const banco = await bancoDoUsuario();
  const hoje = hojeEmSaoPaulo();
  const corte = `${somarDias(hoje, -30)}T00:00:00-03:00`;
  const { data, error } = await banco
    .from("clientes")
    .select("*, consultor:perfis!clientes_consultor_id_fkey(nome)")
    .or(`etapa.in.(novo,conversando,cotacao_enviada,negociando),atualizado_em.gte.${corte}`)
    .order("atualizado_em", { ascending: false })
    .limit(500);
  if (error) throw new Error("Não foi possível carregar o funil.");
  const gestor = perfil.papel === "gestor";

  return (
    <div className="pagina larga">
      <header className="cabecalho">
        <div>
          <h1>Funil</h1>
          <p className="suave">{gestor ? "O time todo." : "Os seus clientes."} Fechados e perdidos: últimos 30 dias.</p>
        </div>
      </header>
      <div className="funil">
        {ETAPAS.map((etapa) => {
          const daEtapa = (data ?? []).filter((c) => c.etapa === etapa);
          return (
            <section key={etapa} className={`coluna etapa-coluna-${etapa}`} aria-labelledby={`coluna-${etapa}`}>
              <h2 id={`coluna-${etapa}`}>
                {ROTULO_ETAPA[etapa]} <span className="contador">{daEtapa.length}</span>
              </h2>
              {daEtapa.length === 0 ? (
                <p className="suave">Ninguém aqui.</p>
              ) : (
                <ul>
                  {daEtapa.map((c) => {
                    const doDia = paraClienteDoDia(c);
                    const carro = [c.veiculo_modelo, c.veiculo_ano].filter(Boolean).join(" ");
                    return (
                      <li key={c.id}>
                        <Link href={`/clientes/${c.id}`} className="cartao-funil">
                          <strong>{c.nome}</strong>
                          {(carro || (gestor && c.consultor)) && (
                            <small className="suave">{[carro, gestor ? c.consultor?.nome : null].filter(Boolean).join(" · ")}</small>
                          )}
                          <span className="etiquetas">
                            <span className={`etiqueta temperatura-${c.temperatura}`}>{ROTULO_TEMPERATURA[doDia.temperatura]}</span>
                            {estaEsfriando(doDia, hoje) && <span className="etiqueta esfriando">Esfriando</span>}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
