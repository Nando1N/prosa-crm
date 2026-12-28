import type { ReactNode } from "react";
import { Demora } from "./demora";

/** O desenho de cada tela enquanto os dados chegam: mesmo lugar e tamanho do conteúdo, para nada pular. */

function Linha({ largura = "100%", altura }: { largura?: string; altura?: string }) {
  return <span className="esqueleto-linha" style={{ width: largura, height: altura }} />;
}

const vezes = (n: number) => Array.from({ length: n }, (_, i) => i);

function Base({ children, destaque = true }: { children: ReactNode; destaque?: boolean }) {
  return (
    <div className="pagina esqueleto" role="status" aria-label="Carregando">
      <div className={destaque ? "cabecalho destaque" : undefined}>
        <div className="esqueleto-bloco cabecalho-texto">
          <Linha largura="11rem" altura="1.9rem" />
          <Linha largura="min(20rem, 80%)" />
        </div>
      </div>
      <Demora />
      {children}
    </div>
  );
}

const Cartao = ({ linhas }: { linhas: string[] }) => (
  <div className="cartao esqueleto-bloco">
    {linhas.map((l, i) => (
      <Linha key={i} largura={l} />
    ))}
  </div>
);

export function EsqueletoDeLista() {
  return (
    <Base>
      <Cartao linhas={["30%", "100%"]} />
      <div className="lista-clientes">
        {vezes(7).map((i) => (
          <div key={i} className="esqueleto-bloco esqueleto-item">
            <Linha largura={i % 2 ? "9rem" : "12rem"} />
            <Linha largura="6rem" />
          </div>
        ))}
      </div>
    </Base>
  );
}

export function EsqueletoDeClientes() {
  return (
    <Base>
      <div className="indicadores">
        {vezes(6).map((i) => (
          <div key={i} className="indicador esqueleto-bloco">
            <Linha largura="60%" altura="1.7rem" />
            <Linha largura="80%" />
          </div>
        ))}
      </div>
      <Linha altura="3rem" />
      <div className="lista-clientes">
        {vezes(9).map((i) => (
          <div key={i} className="esqueleto-bloco esqueleto-item">
            <Linha largura={i % 2 ? "9rem" : "12rem"} />
            <Linha largura="6rem" />
          </div>
        ))}
      </div>
    </Base>
  );
}

export function EsqueletoDePainel() {
  return (
    <Base>
      <div className="numeros-painel">
        {vezes(6).map((i) => (
          <div key={i} className="numero">
            <Linha largura="1.1rem" altura="1.1rem" />
            <Linha largura="3.5rem" altura="1.7rem" />
            <Linha largura="80%" />
          </div>
        ))}
      </div>
      <Cartao linhas={["40%", "100%", "100%", "100%"]} />
      <div className="painel-grade">
        <Cartao linhas={["40%", "90%", "70%", "80%", "60%"]} />
        <Cartao linhas={["40%", "80%", "95%", "60%", "70%"]} />
      </div>
    </Base>
  );
}

export function EsqueletoDeFicha() {
  return (
    <Base destaque={false}>
      <div className="ficha">
        <div className="ficha-principal">
          <Linha altura="2.9rem" />
          <Cartao linhas={["25%", "90%", "70%"]} />
          <Cartao linhas={["35%", "60%", "85%", "50%"]} />
        </div>
        <div className="ficha-lateral">
          <Cartao linhas={["30%", "100%", "45%"]} />
          <Cartao linhas={["45%", "100%", "100%", "50%"]} />
        </div>
      </div>
    </Base>
  );
}

export function EsqueletoDeFunil() {
  return (
    <Base>
      <div className="funil">
        {vezes(6).map((i) => (
          <div key={i} className="coluna esqueleto-bloco">
            <Linha largura="60%" />
            {vezes(4 - (i % 3)).map((j) => (
              <div key={j} className="cartao-funil">
                <Linha largura="80%" />
                <Linha largura="50%" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </Base>
  );
}

export function EsqueletoDeFormulario() {
  return (
    <Base>
      <div className="cartao esqueleto-bloco">
        {vezes(4).map((i) => (
          <div key={i} className="esqueleto-bloco">
            <Linha largura="6rem" />
            <Linha altura="2.75rem" />
          </div>
        ))}
      </div>
    </Base>
  );
}
