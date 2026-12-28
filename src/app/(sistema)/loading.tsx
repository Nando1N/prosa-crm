import { Simbolo } from "@/componentes/marca";

/** Enquanto a tela carrega: o desenho dos cartões, sem texto inventado. */
export default function Carregando() {
  return (
    <div className="esqueleto" role="status" aria-label="Carregando">
      <Simbolo altura={34} animado />
      <div className="esqueleto-linha esqueleto-titulo" />
      <div className="esqueleto-linha esqueleto-curta" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="cartao esqueleto-cartao">
          <div className="esqueleto-linha esqueleto-media" />
          <div className="esqueleto-linha" />
        </div>
      ))}
    </div>
  );
}
