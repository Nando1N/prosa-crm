"use client";

import { Check, Tag } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, startTransition, useOptimistic, useRef, useState } from "react";
import type { Marcador } from "@/motor/marcadores";
import type { Retorno } from "./formulario";

export function EtiquetaDoMarcador({ marcador }: { marcador: Pick<Marcador, "nome" | "cor"> }) {
  return <span className={`marcador cor-${marcador.cor}`}>{marcador.nome}</span>;
}

/** RN-41: os marcadores do cliente. Tocar põe ou tira na hora. */
export function MarcadoresDoCliente({
  marcados,
  todos,
  marcar,
  podeCriar,
}: {
  marcados: string[];
  todos: Marcador[];
  marcar: (marcadorId: string, marcar: boolean) => Promise<Retorno>;
  podeCriar: boolean;
}) {
  const [atuais, mudarNaTela] = useOptimistic(marcados, (lista: string[], m: { id: string; por: boolean }) => (m.por ? [...lista, m.id] : lista.filter((id) => id !== m.id)));
  const [erro, setErro] = useState("");
  const [lugar, setLugar] = useState<CSSProperties>({});
  const botao = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const trocar = (id: string) =>
    startTransition(async () => {
      const por = !atuais.includes(id);
      mudarNaTela({ id, por });
      const r = await marcar(id, por).catch(() => ({ erro: "Sem resposta do servidor." }));
      setErro(r?.erro ?? "");
    });

  return (
    <>
      {todos.filter((m) => atuais.includes(m.id)).map((m) => <EtiquetaDoMarcador key={m.id} marcador={m} />)}
      <button
        ref={botao}
        type="button"
        className="mais-marcador"
        aria-haspopup="dialog"
        onClick={() => {
          const b = botao.current!.getBoundingClientRect();
          setLugar({ top: b.bottom + 6, left: Math.max(8, Math.min(b.left, innerWidth - 264)) });
          caixa.current?.showPopover();
        }}
      >
        <Tag className="icone" aria-hidden />
        {atuais.length ? "Marcadores" : "Marcar"}
      </button>
      <div ref={caixa} popover="auto" className="menu-de-acoes escolher-marcadores" role="group" aria-label="Marcadores do cliente" style={lugar}>
        {todos.map((m) => (
          <button key={m.id} type="button" role="checkbox" aria-checked={atuais.includes(m.id)} onClick={() => trocar(m.id)}>
            <EtiquetaDoMarcador marcador={m} />
            {atuais.includes(m.id) && <Check className="icone" aria-hidden />}
          </button>
        ))}
        {todos.length === 0 && <p className="suave">{podeCriar ? "Nenhum marcador ainda." : "O gestor ainda não criou marcadores."}</p>}
        {podeCriar && <Link href="/ajustes?aba=marcadores">Criar ou mudar marcadores</Link>}
        {erro && (
          <p className="com-erro" role="alert">
            {erro}
          </p>
        )}
      </div>
    </>
  );
}
