"use client";

import { BookOpen, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { abrirFolha, Folha } from "./folha";

const ID = "ajuda";
const MANUAL = "https://github.com/Nando1N/prosa-crm/blob/main/docs/manual/manual.md";
export const abrirAjuda = () => abrirFolha(ID);

/** A ajuda e os atalhos. Todos usam Ctrl ou Alt, para nunca disparar enquanto alguém escreve. */
export function Ajuda({ telas }: { telas: { href: string; rotulo: string }[] }) {
  const rota = useRouter();

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key === "/") {
        e.preventDefault();
        abrirAjuda();
      }
      // Ctrl junto com Alt é o AltGr, que escreve caracteres.
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector("dialog[open]")) return;
      const destino = e.code === "KeyN" ? "/clientes/novo" : telas[Number(/^Digit([1-9])$/.exec(e.code)?.[1]) - 1]?.href;
      if (!destino) return;
      e.preventDefault();
      rota.push(destino);
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, [rota, telas]);

  const atalhos = [
    { nome: "Buscar", teclas: ["Ctrl", "K"] },
    { nome: "Cliente novo", teclas: ["Alt", "N"] },
    ...telas.map((t, i) => ({ nome: t.rotulo, teclas: ["Alt", String(i + 1)] })),
    { nome: "Recolher ou abrir o menu", teclas: ["Ctrl", "B"] },
    { nome: "Esta ajuda", teclas: ["Ctrl", "/"] },
  ];
  return (
    <Folha id={ID} titulo="Ajuda" lateral>
      <a className="aviso-do-menu" href={MANUAL} target="_blank" rel="noreferrer">
        <BookOpen className="icone" aria-hidden />
        <span>
          <strong>Manual do Prosa</strong>
          <small>Cada tela, com fotos. Abre em outra aba.</small>
        </span>
        <ExternalLink className="icone" aria-hidden />
      </a>
      <section aria-labelledby="ajuda-palavras">
        <h3 id="ajuda-palavras">As palavras do Prosa</h3>
        <dl className="palavras">
          <dt>Esfriando</dt>
          <dd>Cliente em andamento há dias sem conversa. O limite muda com a etapa.</dd>
          <dt>Temperatura</dt>
          <dd>O quanto o cliente está perto de fechar: quente, morno ou frio.</dd>
          <dt>Próximo contato</dt>
          <dd>O dia combinado para falar de novo. É ele que põe o cliente nos avisos.</dd>
        </dl>
      </section>
      <section aria-labelledby="ajuda-atalhos" className="so-com-teclado">
        <h3 id="ajuda-atalhos">Atalhos do teclado</h3>
        <dl className="atalhos">
          {atalhos.map(({ nome, teclas }) => (
            <div key={nome}>
              <dt>{nome}</dt>
              <dd>
                {teclas.map((t) => (
                  <kbd key={t}>{t}</kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </Folha>
  );
}
