import { Logo } from "./marca";

/** A abertura da marca: uma vez por sessão, menos de 1 segundo, sem segurar nenhum toque. O CSS faz tudo. */
export function Abertura() {
  return (
    <div className="abertura" aria-hidden>
      <Logo altura={72} />
    </div>
  );
}
