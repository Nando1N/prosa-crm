"use client";

import { Pencil, Users } from "lucide-react";
import Link from "next/link";
import { type RefObject, useEffect, useRef, useState } from "react";
import { CORES_DO_MARCADOR, type CorDoMarcador, type Marcador, ROTULO_COR } from "@/motor/marcadores";
import { BotaoEnviar } from "./base";
import { BotaoDeAcao } from "./botao-de-acao";
import { type Acao, Campo, Formulario, type Retorno } from "./formulario";
import { EtiquetaDoMarcador } from "./marcadores";

export type MarcadorComUso = Marcador & { clientes: number };
type Acoes = { criar: Acao; salvar: (id: string, anterior: Retorno, dados: FormData) => Promise<Retorno>; apagar: (id: string) => Promise<Retorno> };

const quantos = (n: number) => (n === 0 ? "Nenhum cliente" : n === 1 ? "1 cliente" : `${n} clientes`);

/**
 * O nome e a cor, com a etiqueta pronta ao lado: o gestor vê como fica antes de salvar.
 * `focarAoAbrir` leva o cursor ao nome quando a linha entra em edição; o formulário de novo marcador não o usa.
 */
function CamposDoMarcador({ marcador, focarAoAbrir = false, refDoNome }: { marcador?: Marcador; focarAoAbrir?: boolean; refDoNome?: RefObject<HTMLInputElement | null> }) {
  const [nome, setNome] = useState(marcador?.nome ?? "");
  const [cor, setCor] = useState<CorDoMarcador>(marcador?.cor ?? "azul");
  const proprio = useRef<HTMLInputElement>(null);
  const campoDoNome = refDoNome ?? proprio;
  useEffect(() => {
    if (focarAoAbrir) campoDoNome.current?.focus();
  }, [focarAoAbrir, campoDoNome]);
  return (
    <div className="campos-do-marcador">
      <Campo rotulo="Nome">
        <input ref={campoDoNome} name="nome" required maxLength={30} autoComplete="off" placeholder="Ex.: Indicação" value={nome} onChange={(e) => setNome(e.target.value)} />
      </Campo>
      <fieldset className="cores-do-marcador">
        <legend>Cor</legend>
        {CORES_DO_MARCADOR.map((c) => (
          <label key={c} className={`marcador cor-${c}`}>
            <input type="radio" name="cor" value={c} checked={cor === c} onChange={() => setCor(c)} />
            {ROTULO_COR[c]}
          </label>
        ))}
      </fieldset>
      <p className="suave previa-do-marcador" aria-hidden>
        Fica assim: <EtiquetaDoMarcador marcador={{ nome: nome.trim() || "Marcador", cor }} />
      </p>
    </div>
  );
}

/** RN-41: a lista de marcadores do time. Cada um diz em quantos clientes está, e leva até eles. */
export function GerenciarMarcadores({ marcadores, maximo, acoes }: { marcadores: MarcadorComUso[]; maximo: number; acoes: Acoes }) {
  const [editando, setEditando] = useState<string | null>(null);
  const [vez, setVez] = useState(0);
  const [recado, setRecado] = useState("");
  /** O marcador que este gestor acabou de mandar apagar: quando a linha some, o foco precisa de um lugar. */
  const [apagado, setApagado] = useState<string | null>(null);
  const lapis = useRef(new Map<string, HTMLButtonElement>());
  const lista = useRef<HTMLUListElement>(null);
  const nomeDoNovo = useRef<HTMLInputElement>(null);

  // Fechou a edição (salvou ou cancelou): o foco volta para o lápis daquela linha.
  const editandoAntes = useRef<string | null>(null);
  useEffect(() => {
    const antes = editandoAntes.current;
    editandoAntes.current = editando;
    if (antes && !editando) lapis.current.get(antes)?.focus();
  }, [editando]);

  // Apagou e a linha saiu da lista: o foco vai para o nome do novo marcador, ou para a lista.
  const atendido = useRef<string | null>(null);
  useEffect(() => {
    if (!apagado || atendido.current === apagado || marcadores.some((m) => m.id === apagado)) return;
    atendido.current = apagado;
    (nomeDoNovo.current ?? lista.current)?.focus();
  }, [apagado, marcadores]);

  return (
    <div className="marcadores-do-time">
      {marcadores.length === 0 ? (
        <p className="suave">Nenhum marcador ainda. Crie o primeiro aqui embaixo.</p>
      ) : (
        <ul ref={lista} tabIndex={-1} aria-label="Marcadores do time">
          {marcadores.map((m) => (
            <li key={m.id} data-editando={editando === m.id || undefined}>
              {editando === m.id ? (
                <Formulario
                  acao={acoes.salvar.bind(null, m.id)}
                  aoConcluir={() => setEditando(null)}
                  rodape={(enviando) => (
                    <div className="acoes">
                      <BotaoEnviar enviando={enviando}>Salvar</BotaoEnviar>
                      <button type="button" className="botao claro" onClick={() => setEditando(null)} disabled={enviando}>
                        Cancelar
                      </button>
                    </div>
                  )}
                >
                  <CamposDoMarcador marcador={m} focarAoAbrir />
                </Formulario>
              ) : (
                <>
                  <span className="marcador-e-uso">
                    <EtiquetaDoMarcador marcador={m} />
                    <span className="suave">{quantos(m.clientes)}</span>
                  </span>
                  <span className="acoes-do-marcador">
                    {m.clientes > 0 && (
                      <Link href={`/clientes?marcador=${m.id}`} className="botao-de-linha" aria-label={`Ver os clientes com ${m.nome}`} title="Ver os clientes">
                        <Users className="icone" aria-hidden />
                      </Link>
                    )}
                    <button
                      ref={(el) => {
                        if (el) lapis.current.set(m.id, el);
                        else lapis.current.delete(m.id);
                      }}
                      type="button"
                      className="botao-de-linha"
                      onClick={() => setEditando(m.id)}
                      aria-label={`Mudar o marcador ${m.nome}`}
                      title="Mudar"
                    >
                      <Pencil className="icone" aria-hidden />
                    </button>
                    <BotaoDeAcao
                      acao={async () => {
                        const retorno = await acoes.apagar(m.id);
                        if (!retorno?.erro) setApagado(m.id);
                        return retorno;
                      }}
                      rotulo="Apagar"
                      classe="perigo"
                      confirmar={`Apagar ${m.nome}? ${m.clientes === 0 ? "Nenhum cliente usa." : `${quantos(m.clientes)} ${m.clientes === 1 ? "perde" : "perdem"} este marcador.`}`}
                    />
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {marcadores.length < maximo ? (
        <div className="novo-marcador">
          <h3>Novo marcador</h3>
          <Formulario
            key={vez}
            acao={acoes.criar}
            botao="Criar marcador"
            aoConcluir={(dito) => {
              setRecado(dito);
              setVez((v) => v + 1);
            }}
          >
            <CamposDoMarcador refDoNome={nomeDoNovo} />
          </Formulario>
          {recado && (
            <p className="recado ok" role="status">
              {recado}
            </p>
          )}
        </div>
      ) : (
        <p className="suave">O time já tem {maximo} marcadores, o limite. Apague um para criar outro.</p>
      )}
    </div>
  );
}
