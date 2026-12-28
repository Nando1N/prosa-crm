import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useId } from "react";
import { type Etapa, ROTULO_ETAPA, ROTULO_TEMPERATURA, type Temperatura } from "@/motor/funil";
import { CampoDePontos } from "./campo-de-pontos";
import { IconeDaTemperatura } from "./icones-do-funil";
import { iniciais } from "./iniciais";
import { Pontos } from "./marca";

/** As peças que toda tela usa. Tela nova começa por aqui, sem copiar marcação. */

/** O topo da página: voltar, avatar, título, uma linha de apoio e a ação principal. */
export function Cabecalho({
  titulo,
  apoio,
  voltar,
  acao,
  avatar,
  destaque = !voltar,
  children,
}: {
  titulo: ReactNode;
  apoio?: ReactNode;
  voltar?: { href: string; rotulo: string };
  acao?: ReactNode;
  avatar?: ReactNode;
  /** A faixa carbono com o campo de pontos. É o padrão das telas do menu. */
  destaque?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className={destaque ? "cabecalho destaque" : "cabecalho"}>
      {destaque && <CampoDePontos />}
      {avatar}
      <div className="cabecalho-texto">
        {voltar && (
          <Link href={voltar.href} className="voltar">
            ← {voltar.rotulo}
          </Link>
        )}
        <h1>{titulo}</h1>
        {apoio && <p className="suave">{apoio}</p>}
        {children}
      </div>
      {acao}
    </header>
  );
}

/** Um bloco da página, com o título já ligado à região para o leitor de tela. */
/** `ancora` é o nome que um link da própria página usa para chegar aqui (`#precos`). */
export function Cartao({ titulo, contador, classe = "", ancora, children }: { titulo: ReactNode; contador?: number; classe?: string; ancora?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section id={ancora} className={`cartao ${classe}`.trim()} aria-labelledby={id}>
      <h2 id={id}>
        {titulo}
        {contador !== undefined && (
          <>
            {" "}
            <span className="contador">{contador}</span>
          </>
        )}
      </h2>
      {children}
    </section>
  );
}

export function EtiquetaDaEtapa({ etapa }: { etapa: string }) {
  return <span className={`etiqueta etapa-${etapa}`}>{ROTULO_ETAPA[etapa as Etapa]}</span>;
}

export function EtiquetaDaTemperatura({ temperatura }: { temperatura: string }) {
  return <span className={`etiqueta temperatura-${temperatura}`}><IconeDaTemperatura temperatura={temperatura as Temperatura} />{ROTULO_TEMPERATURA[temperatura as Temperatura]}</span>;
}

/** A foto da pessoa ou as iniciais. É enfeite: o nome sempre aparece escrito ao lado ou em `rotulo`. */
export function Avatar({ nome, foto, rotulo, grande = false }: { nome: string; foto?: string | null; rotulo?: string; grande?: boolean }) {
  const ler = rotulo ? { role: "img", title: rotulo, "aria-label": rotulo } : { "aria-hidden": true };
  return (
    <span className={grande ? "avatar grande" : "avatar"} {...ler}>
      {foto ? <Image src={foto} alt="" width={96} height={96} unoptimized /> : iniciais(nome)}
    </span>
  );
}

/** O botão que envia: trava e mostra os três pontos enquanto o servidor responde. */
export function BotaoEnviar({ enviando, children }: { enviando: boolean; children: ReactNode }) {
  return (
    <button className="botao" disabled={enviando} aria-busy={enviando || undefined}>
      {enviando ? (
        <>
          Um instante
          <Pontos />
        </>
      ) : (
        children
      )}
    </button>
  );
}
