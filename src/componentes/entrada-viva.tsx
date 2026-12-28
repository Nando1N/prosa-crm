"use client";

import { Pause, Play } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { CampoDePontos } from "./campo-de-pontos";
import { Logo, Pontos } from "./marca";

const EXEMPLOS = [
  { fala: "Quanto fica a proteção pra um Onix 2019? Me chama sexta de manhã.", ficha: [["Carro", "Onix 2019"], ["Interesse", "Cotação"], ["Próximo passo", "Chamar na sexta, de manhã"]] },
  { fala: "Achei a adesão cara… vou ver com a minha esposa e te falo amanhã.", ficha: [["Objeção", "Adesão cara"], ["Temperatura", "Morno"], ["Próximo passo", "Retomar amanhã"]] },
  { fala: "Fechado! Pode mandar o contrato do Corolla.", ficha: [["Carro", "Corolla"], ["Etapa", "Fechado, para confirmar"], ["Próximo passo", "Enviar o contrato"]] },
] as const;

/** Os momentos do exemplo: o cliente digita, a mensagem chega e a ficha se preenche linha a linha. */
const DIGITANDO = 0;
const CHEGOU = 1;
const COMPLETO = CHEGOU + EXEMPLOS[0].ficha.length;
const TEMPO = (momento: number) => (momento === DIGITANDO ? 1300 : momento === CHEGOU ? 900 : momento === COMPLETO ? 4200 : 550);

function ExemploVivo({ parado }: { parado: boolean }) {
  // Começa completo: sem JavaScript, ou com menos movimento, o exemplo já está inteiro.
  const [{ qual, momento }, setCena] = useState({ qual: 0, momento: COMPLETO });
  useEffect(() => {
    if (parado || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const relogio = setTimeout(() => setCena(momento === COMPLETO ? { qual: (qual + 1) % EXEMPLOS.length, momento: DIGITANDO } : { qual, momento: momento + 1 }), TEMPO(momento));
    return () => clearTimeout(relogio);
  }, [qual, momento, parado]);
  const exemplo = EXEMPLOS[qual]!;
  return (
    <figure className="entrada-exemplo" data-calma>
      <figcaption>Exemplo com dados fictícios</figcaption>
      <div className="entrada-fala">
        {momento === DIGITANDO ? (
          <span key="digitando" className="entrada-balao">
            <Pontos />
          </span>
        ) : (
          <blockquote key={qual} className="entrada-balao">
            {exemplo.fala}
          </blockquote>
        )}
      </div>
      <dl>
        {exemplo.ficha.map(([campo, valor], i) => (
          <div key={i}>
            <dt>{campo}</dt>
            {momento > CHEGOU + i ? <dd key={valor}>{valor}</dd> : <dd className="entrada-vazio" aria-hidden />}
          </div>
        ))}
      </dl>
    </figure>
  );
}

/** A tela de entrar: o fundo em conversa, a ideia do produto acontecendo e o formulário num cartão. */
export function EntradaViva({ children }: { children: ReactNode }) {
  const [parado, setParado] = useState(false);
  const Icone = parado ? Play : Pause;
  return (
    <main className="entrada">
      <CampoDePontos conversa parado={parado} />
      <section className="entrada-texto">
        <div data-calma>
          <Logo altura={52} animado />
        </div>
        <div data-calma>
          <h1>Conversas que movem negócios.</h1>
          <p>O cliente fala no WhatsApp. O Prosa preenche a ficha, move o funil e diz o próximo passo. Você só confere.</p>
        </div>
        <ExemploVivo parado={parado} />
      </section>
      <section className="entrada-formulario">{children}</section>
      <button type="button" className="entrada-pausa" onClick={() => setParado(!parado)} aria-label={parado ? "Voltar a animar o fundo" : "Parar a animação do fundo"}>
        <Icone className="icone" aria-hidden />
      </button>
    </main>
  );
}
