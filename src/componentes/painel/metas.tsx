import type { Acao } from "../formulario";
import { Campo, Formulario } from "../formulario";
import { Cartao } from "../base";
import { EntradaComMascara } from "../entradas";
import type { Painel } from "@/motor/paineis";
import { BarraDaMeta } from "./barras";

/** RN-30: as metas de vendas do mês. Com `salvar`, o gestor também define os números. */
export function MetasDoMes({ mes, p, geral, salvar }: { mes: string; p: Painel; geral: string; salvar?: Acao }) {
  const individuais = p.porConsultor.filter((c) => c.meta);
  return (
    <Cartao titulo={`Metas de vendas de ${mes}`}>
      <div className="metas-do-mes">
        {p.meta ? <BarraDaMeta rotulo={geral} resultado={p.vendas} meta={p.meta} /> : <p className="suave">Sem meta do time neste mês.</p>}
        {p.porConsultor.length > 1 && individuais.map((c) => <BarraDaMeta key={c.id} rotulo={c.nome} resultado={c.vendas} meta={c.meta} />)}
      </div>
      {salvar && (
        <details>
          <summary>Definir metas</summary>
          <Formulario acao={salvar} botao="Salvar metas">
            <div className="grade-campos">
              <Campo rotulo="Time todo" dica="Vendas no mês. Vazio tira a meta.">
                <EntradaComMascara mascara="inteiro" name="meta_time" defaultValue={p.meta?.alvo ?? ""} />
              </Campo>
              {p.porConsultor.map((c) => (
                <Campo key={c.id} rotulo={c.nome}>
                  <EntradaComMascara mascara="inteiro" name={`meta_${c.id}`} defaultValue={c.meta?.alvo ?? ""} />
                </Campo>
              ))}
            </div>
          </Formulario>
        </details>
      )}
    </Cartao>
  );
}
