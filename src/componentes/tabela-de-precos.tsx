"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { LinhaDaTabela } from "@/motor/fipe";
import { mascarar } from "@/motor/mascaras";
import { type FaixaDigitada, MAXIMO_DE_FAIXAS } from "@/motor/tabela-de-precos";
import { EntradaComMascara } from "./entradas";
import { type Acao, Formulario } from "./formulario";

const COLUNAS: { nome: keyof FaixaDigitada; rotulo: string }[] = [
  { nome: "ate_valor", rotulo: "Carro até (R$)" },
  { nome: "mensalidade", rotulo: "Mensalidade (R$)" },
  { nome: "adesao", rotulo: "Adesão (R$)" },
];

/** RN-36: edita as faixas de preço. Cada faixa tem uma chave própria, para tirar uma do meio sem embaralhar as outras. */
export function TabelaDePrecos({ tabela, acao }: { tabela: LinhaDaTabela[]; acao: Acao }) {
  const proxima = useRef(tabela.length);
  const [faixas, setFaixas] = useState(() => tabela.map((faixa, chave) => ({ chave, faixa: faixa as LinhaDaTabela | null })));
  return (
    <Formulario acao={acao} botao="Salvar tabela" avisarAoSair>
      <div className="faixas" role="group" aria-label="Faixas de preço">
        <div className="faixa faixa-titulo" aria-hidden>
          {COLUNAS.map((c) => (
            <span key={c.nome}>{c.rotulo}</span>
          ))}
        </div>
        {faixas.map(({ chave, faixa }, i) => (
          <div key={chave} className="faixa">
            {COLUNAS.map((c) => (
              <EntradaComMascara
                key={c.nome}
                mascara="reais"
                name={`${c.nome}-${i}`}
                aria-label={`${c.rotulo}, faixa ${i + 1}`}
                required
                autoFocus={!faixa && c.nome === "ate_valor"}
                defaultValue={faixa ? mascarar("reais", String(faixa[c.nome])) : ""}
              />
            ))}
            <button type="button" className="botao-fechar" aria-label={`Tirar a faixa ${i + 1}`} disabled={faixas.length === 1} onClick={() => setFaixas(faixas.filter((f) => f.chave !== chave))}>
              <Trash2 className="icone" aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="botao claro pequeno"
        disabled={faixas.length >= MAXIMO_DE_FAIXAS}
        onClick={() => setFaixas([...faixas, { chave: proxima.current++, faixa: null }])}
      >
        <Plus className="icone" aria-hidden />
        Outra faixa
      </button>
    </Formulario>
  );
}
