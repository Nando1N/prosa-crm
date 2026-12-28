import Link from "next/link";
import { classificar, type LinhaDoConsultor } from "@/motor/paineis";
import type { LinhaDoTime } from "@/motor/time";
import { Avatar, Cartao } from "../base";

/** RN-23 e RN-30: o time, do maior resultado para o menor. No celular, cada linha vira um cartão. */
export function Classificacao({ resultados, carteiras }: { resultados: LinhaDoConsultor[]; carteiras: LinhaDoTime[] }) {
  const carteiraDe = new Map(carteiras.map((c) => [c.consultor.id, c]));
  if (resultados.length === 0)
    return (
      <Cartao titulo="Desempenho do time">
        <p className="suave">
          Nenhum consultor ativo. <Link href="/pessoas">Criar um em Pessoas</Link>
        </p>
      </Cartao>
    );
  return (
    <Cartao titulo="Desempenho do time">
      <div className="tabela-rolavel" tabIndex={0} role="region" aria-label="Desempenho do time em tabela">
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Consultor</th>
              <th scope="col">Vendas</th>
              <th scope="col">Conversão</th>
              <th scope="col">Propostas</th>
              <th scope="col">Leads</th>
              <th scope="col">Ativos</th>
              <th scope="col">Atrasados</th>
              <th scope="col">Esfriando</th>
              <th scope="col">Conversas em 7 dias</th>
            </tr>
          </thead>
          <tbody>
            {classificar(resultados).map((r, i) => {
              const c = carteiraDe.get(r.id);
              return (
                <tr key={r.id}>
                  <th scope="row">
                    <Link href={`/time?consultor=${r.id}`} className="posicao">
                      <span className="posicao-numero">{i + 1}º</span>
                      <Avatar nome={r.nome} />
                      {r.nome}
                    </Link>
                  </th>
                  <td data-rotulo="Vendas">
                    <span>
                      <strong>{r.vendas}</strong>
                      {r.meta ? ` de ${r.meta.alvo}` : ""}
                    </span>
                  </td>
                  <td data-rotulo="Conversão">{r.conversao === null ? "–" : `${r.conversao}%`}</td>
                  <td data-rotulo="Propostas">{r.propostas}</td>
                  <td data-rotulo="Leads">{r.leads}</td>
                  <td data-rotulo="Ativos">{r.ativos}</td>
                  <td data-rotulo="Atrasados" className={c?.atrasados ? "numero-alerta" : undefined}>
                    {c?.atrasados ?? 0}
                  </td>
                  <td data-rotulo="Esfriando" className={c?.esfriando ? "numero-alerta" : undefined}>
                    {c?.esfriando ?? 0}
                  </td>
                  <td data-rotulo="Conversas em 7 dias" className={c?.conversas7Dias ? undefined : "numero-alerta"}>
                    {c?.conversas7Dias ?? 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="suave">Vendas, conversão, propostas e leads são do período. Ativos, atrasados e esfriando são de agora.</p>
    </Cartao>
  );
}
