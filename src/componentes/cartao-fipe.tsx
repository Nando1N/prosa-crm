import { BotaoDeAcao } from "./botao-de-acao";
import type { Retorno } from "./formulario";
import { cotar, type LinhaDaTabela, propostaPronta, textoDaCotacao, textoDaFaixa } from "@/motor/fipe";

/** RN-28: o valor FIPE do carro e a cotação pela tabela da associação. */
export function CartaoFipe({
  nome,
  carro,
  fipe,
  tabela,
  consultar,
}: {
  nome: string;
  carro: string | null;
  fipe: { minimo: number; maximo: number; versoes: number; descricao: string | null; referencia: string } | null;
  tabela: LinhaDaTabela[];
  consultar: (anterior: Retorno) => Promise<Retorno>;
}) {
  const cotacao = fipe ? cotar(tabela, fipe) : null;
  return (
    <section className="cartao" aria-labelledby="titulo-fipe">
      <h2 id="titulo-fipe">Valor FIPE e cotação</h2>
      {!carro ? (
        <p className="suave">Quando a ficha tiver o modelo e o ano do carro, o Prosa consulta a tabela FIPE sozinho.</p>
      ) : fipe ? (
        <>
          <p className="fipe-valor">
            <strong>{textoDaFaixa(fipe)}</strong>
            <span className="suave">
              {" "}
              · {carro} · FIPE de {fipe.referencia}
              {fipe.versoes > 1 ? ` · ${fipe.versoes} versões` : fipe.descricao ? ` · ${fipe.descricao}` : ""}
            </span>
          </p>
          {cotacao ? (
            <>
              <p>
                <strong>Proteção:</strong> {textoDaCotacao(cotacao)} <span className="suave">(tabela da associação)</span>
              </p>
              <div className="mensagem-pronta">
                <strong>Proposta pronta</strong>
                <p>{propostaPronta(nome, carro, fipe, cotacao)}</p>
              </div>
            </>
          ) : (
            <p className="suave">O valor do carro passa da tabela de preços: cotação sob consulta.</p>
          )}
        </>
      ) : (
        <p className="suave">Ainda sem valor FIPE para {carro}.</p>
      )}
      {carro && <BotaoDeAcao acao={consultar} rotulo={fipe ? "Consultar de novo" : "Consultar a FIPE"} />}
    </section>
  );
}
