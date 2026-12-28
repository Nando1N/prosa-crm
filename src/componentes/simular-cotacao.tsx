"use client";

import { useState } from "react";
import { type LinhaDaTabela, linhaDaTabela, reais } from "@/motor/fipe";
import { EntradaComMascara } from "./entradas";
import { Campo } from "./formulario";

/** RN-36: o gestor testa um valor de carro e vê o que a ficha cotaria com a tabela salva. É a mesma conta da ficha. */
export function SimularCotacao({ tabela }: { tabela: LinhaDaTabela[] }) {
  const [texto, setTexto] = useState("");
  const valor = Number(texto.replace(/\D/g, ""));
  const faixa = valor ? linhaDaTabela(tabela, valor) : null;
  const ultima = tabela.at(-1);
  return (
    <div className="simular">
      <Campo rotulo="Valor do carro (R$)" dica="O valor FIPE. A conta usa a tabela salva.">
        <EntradaComMascara mascara="reais" placeholder="60.000" maxLength={11} onChange={(e) => setTexto(e.target.value)} />
      </Campo>
      <output className="resultado-da-simulacao" data-vazio={!valor || undefined}>
        {!valor ? (
          <span className="suave">Escreva um valor para ver a cotação.</span>
        ) : faixa ? (
          <>
            <strong>{reais(faixa.mensalidade)} por mês</strong>
            <span>+ adesão de {reais(faixa.adesao)}</span>
            <small className="suave">Faixa dos carros de até {reais(faixa.ate_valor)}.</small>
          </>
        ) : (
          <span>
            Sem preço para este valor{ultima ? `: a última faixa vai até ${reais(ultima.ate_valor)}` : ""}. A ficha fica sem cotação; crie uma faixa maior.
          </span>
        )}
      </output>
    </div>
  );
}
