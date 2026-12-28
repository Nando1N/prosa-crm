"use client";

import { Pencil, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CORES_DO_MARCADOR, type CorDoMarcador, type Marcador, ROTULO_COR } from "@/motor/marcadores";
import { BotaoEnviar } from "./base";
import { BotaoDeAcao } from "./botao-de-acao";
import { type Acao, Campo, Formulario, type Retorno } from "./formulario";
import { EtiquetaDoMarcador } from "./marcadores";

export type MarcadorComUso = Marcador & { clientes: number };
type Acoes = { criar: Acao; salvar: (id: string, anterior: Retorno, dados: FormData) => Promise<Retorno>; apagar: (id: string) => Promise<Retorno> };

const quantos = (n: number) => (n === 0 ? "Nenhum cliente" : n === 1 ? "1 cliente" : `${n} clientes`);

/** O nome e a cor, com a etiqueta pronta ao lado: o gestor vê como fica antes de salvar. */
function CamposDoMarcador({ marcador }: { marcador?: Marcador }) {
  const [nome, setNome] = useState(marcador?.nome ?? "");
  const [cor, setCor] = useState<CorDoMarcador>(marcador?.cor ?? "azul");
  return (
    <div className="campos-do-marcador">
      <Campo rotulo="Nome">
        <input name="nome" required maxLength={30} autoComplete="off" placeholder="Ex.: Indicação" value={nome} onChange={(e) => setNome(e.target.value)} />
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

  return (
    <div className="marcadores-do-time">
      {marcadores.length === 0 ? (
        <p className="suave">Nenhum marcador ainda. Crie o primeiro aqui embaixo.</p>
      ) : (
        <ul aria-label="Marcadores do time">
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
                  <CamposDoMarcador marcador={m} />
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
                    <button type="button" className="botao-de-linha" onClick={() => setEditando(m.id)} aria-label={`Mudar o marcador ${m.nome}`} title="Mudar">
                      <Pencil className="icone" aria-hidden />
                    </button>
                    <BotaoDeAcao
                      acao={acoes.apagar.bind(null, m.id)}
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
            <CamposDoMarcador />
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
