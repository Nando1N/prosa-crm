"use client";

import { useEffect, useRef, useState } from "react";
import { type Acao, Formulario } from "./formulario";

/** RN-22: até 2 minutos. A gravação para sozinha. */
const SEGUNDOS_MAXIMOS = 120;
const TAMANHO_MAXIMO = 4 * 1024 * 1024;

/** O primeiro formato que o navegador sabe gravar e a IA sabe ouvir. */
function formatoDeGravacao(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/ogg;codecs=opus", "audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
}

function extensao(tipo: string): string {
  if (tipo.includes("ogg")) return "ogg";
  if (tipo.includes("mp4")) return "m4a";
  return "webm";
}

function relogio(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}

/** Quanto dura um arquivo de áudio, lido no próprio navegador. */
function duracao(arquivo: File): Promise<number> {
  return new Promise((resolver) => {
    const url = URL.createObjectURL(arquivo);
    const audio = new Audio();
    audio.preload = "metadata";
    const fim = (d: number) => {
      URL.revokeObjectURL(url);
      resolver(d);
    };
    audio.onloadedmetadata = () => fim(audio.duration);
    audio.onerror = () => fim(Number.NaN);
    audio.src = url;
  });
}

function CamposDoAudio() {
  const [gravando, setGravando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [pronto, setPronto] = useState<{ url: string; nome: string } | null>(null);
  const [recado, setRecado] = useState("");
  const [podeGravar, setPodeGravar] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const gravador = useRef<MediaRecorder | null>(null);
  const cronometro = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Só depois de montar: o servidor não sabe se o navegador tem microfone.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPodeGravar(Boolean(navigator.mediaDevices?.getUserMedia) && formatoDeGravacao() !== undefined);
    const form = entrada.current?.form;
    const limpar = () => {
      setPronto((p) => {
        if (p) URL.revokeObjectURL(p.url);
        return null;
      });
      setRecado("");
      setSegundos(0);
    };
    form?.addEventListener("reset", limpar);
    return () => {
      form?.removeEventListener("reset", limpar);
      if (cronometro.current) clearInterval(cronometro.current);
      gravador.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function usarArquivo(arquivo: File, origem: string) {
    if (!entrada.current) return;
    const lista = new DataTransfer();
    lista.items.add(arquivo);
    entrada.current.files = lista.files;
    setPronto((p) => {
      if (p) URL.revokeObjectURL(p.url);
      return { url: URL.createObjectURL(arquivo), nome: origem };
    });
  }

  async function gravar() {
    setRecado("");
    const tipo = formatoDeGravacao();
    let fluxo: MediaStream;
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setRecado("O navegador não deixou usar o microfone. Libere o microfone para este site e tente de novo.");
      return;
    }
    const pedacos: Blob[] = [];
    const g = new MediaRecorder(fluxo, tipo ? { mimeType: tipo, audioBitsPerSecond: 32_000 } : undefined);
    g.ondataavailable = (e) => {
      if (e.data.size > 0) pedacos.push(e.data);
    };
    g.onstop = () => {
      fluxo.getTracks().forEach((t) => t.stop());
      if (cronometro.current) clearInterval(cronometro.current);
      setGravando(false);
      const tipoFinal = (g.mimeType || tipo || "audio/webm").split(";")[0]!;
      const arquivo = new File(pedacos, `gravacao.${extensao(tipoFinal)}`, { type: tipoFinal });
      if (arquivo.size === 0) {
        setRecado("A gravação ficou vazia. Tente de novo.");
        return;
      }
      usarArquivo(arquivo, "Gravação pronta");
    };
    gravador.current = g;
    g.start(1000);
    setGravando(true);
    setSegundos(0);
    const inicio = Date.now();
    cronometro.current = setInterval(() => {
      const s = Math.floor((Date.now() - inicio) / 1000);
      setSegundos(s);
      if (s >= SEGUNDOS_MAXIMOS && g.state === "recording") g.stop();
    }, 250);
  }

  function parar() {
    if (gravador.current?.state === "recording") gravador.current.stop();
  }

  return (
    <>
      <fieldset className="campo">
        <legend>Quem fala no áudio?</legend>
        <div className="opcoes">
          <label className="opcao">
            <input type="radio" name="quem_fala" value="consultor" defaultChecked />
            Eu, contando como foi a conversa
          </label>
          <label className="opcao">
            <input type="radio" name="quem_fala" value="cliente" />O cliente, num áudio que ele mandou
          </label>
        </div>
      </fieldset>

      <div className="linha-de-botoes">
        {podeGravar &&
          (gravando ? (
            <button type="button" className="botao perigo" onClick={parar}>
              Parar ({relogio(segundos)} de {relogio(SEGUNDOS_MAXIMOS)})
            </button>
          ) : (
            <button type="button" className="botao claro" onClick={gravar}>
              {pronto ? "Gravar de novo" : "Gravar áudio"}
            </button>
          ))}
        <label className="botao claro arquivo">
          Escolher áudio do WhatsApp
          <input
            ref={entrada}
            type="file"
            name="audio"
            accept="audio/*,.opus,.ogg,.m4a"
            className="escondido"
            disabled={gravando}
            onChange={async (e) => {
              const arquivo = e.currentTarget.files?.[0];
              if (!arquivo) return;
              if (arquivo.size > TAMANHO_MAXIMO) {
                e.currentTarget.value = "";
                setPronto(null);
                setRecado("Áudio grande demais. Mande um de até 2 minutos.");
                return;
              }
              const d = await duracao(arquivo);
              if (Number.isFinite(d) && d > SEGUNDOS_MAXIMOS + 5) {
                if (entrada.current) entrada.current.value = "";
                setPronto(null);
                setRecado(`Este áudio tem ${relogio(Math.round(d))}. Mande um de até 2 minutos.`);
                return;
              }
              setRecado("");
              usarArquivo(arquivo, arquivo.name);
            }}
          />
        </label>
      </div>

      {gravando && (
        <p className="recado aviso" role="status">
          Gravando… fale perto do microfone. Para sozinho em 2 minutos.
        </p>
      )}
      {recado && (
        <p className="recado erro" role="alert">
          {recado}
        </p>
      )}
      {pronto && !gravando && (
        <div className="audio-pronto">
          <p className="suave" role="status">
            {pronto.nome}. Ouça antes de mandar, se quiser.
          </p>
          <audio controls src={pronto.url} />
        </div>
      )}
      <p className="suave">A IA escreve o que foi dito e atualiza a ficha. O áudio não fica guardado, só o texto. Usa duas leituras do dia.</p>
    </>
  );
}

/** Áudio gravado aqui ou enviado do WhatsApp (RN-22). */
export function NovoAudio({ acao }: { acao: Acao }) {
  return (
    <Formulario acao={acao} botao="Transcrever e ler" limparAoConcluir>
      <CamposDoAudio />
    </Formulario>
  );
}
