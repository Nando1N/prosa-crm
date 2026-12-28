"use client";

import { Camera, ImageUp, Trash2, ZoomIn } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState, useTransition } from "react";
import { areaDoRecorte, LADO_DA_FOTO, type Recorte } from "@/motor/foto";
import { Avatar, BotaoEnviar } from "./base";
import { abrirFolha, Folha } from "./folha";
import type { Retorno } from "./formulario";

export type AcaoDaFoto = (dados: FormData) => Promise<Retorno>;
const NO_MEIO: Recorte = { zoom: 1, x: 0, y: 0 };
const PASSO = 0.08;

function desenhar(tela: HTMLCanvasElement, imagem: ImageBitmap, recorte: Recorte) {
  const { lado, x, y } = areaDoRecorte(imagem.width, imagem.height, recorte);
  const papel = tela.getContext("2d")!;
  papel.fillStyle = "white"; // a foto com fundo transparente não fica preta
  papel.fillRect(0, 0, tela.width, tela.height);
  papel.drawImage(imagem, x, y, lado, lado, 0, 0, tela.width, tela.height);
}

/** Reduz no aparelho: sobe só o quadrado escolhido, sem os dados de local que a câmera grava na foto. */
const reduzir = (tela: HTMLCanvasElement) =>
  new Promise<Blob | null>((pronto) => tela.toBlob((b) => (b?.type === "image/webp" ? pronto(b) : tela.toBlob(pronto, "image/jpeg", 0.85)), "image/webp", 0.85));

/** RN-43: o avatar com a câmera. Escolher, enquadrar arrastando e salvar. */
export function FotoDePerfil({ id, nome, foto, acao }: { id: string; nome: string; foto: string | null; acao: AcaoDaFoto }) {
  const folha = `foto-${id}`;
  const arquivo = useRef<HTMLInputElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const arrasto = useRef<{ x: number; y: number; de: Recorte } | null>(null);
  const [imagem, setImagem] = useState<ImageBitmap | null>(null);
  const [recorte, setRecorte] = useState(NO_MEIO);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();

  useEffect(() => {
    if (imagem && tela.current) desenhar(tela.current, imagem, recorte);
  }, [imagem, recorte]);

  const escolher = async (f: File | undefined) => {
    if (!f) return;
    try {
      setImagem(await createImageBitmap(f, { imageOrientation: "from-image" }));
      setRecorte(NO_MEIO);
      setErro("");
    } catch {
      setErro("Não deu para abrir esta foto. Use JPG, PNG ou WebP.");
    }
  };
  const mandar = (dados: FormData) =>
    iniciar(async () => {
      const r = await acao(dados).catch(() => ({ erro: "Sem resposta do servidor. Tente de novo." }));
      if (r?.erro) return setErro(r.erro);
      setImagem(null);
      setErro("");
      (document.getElementById(folha) as HTMLDialogElement | null)?.close();
    });
  const salvar = async () => {
    const blob = await reduzir(tela.current!);
    if (!blob) return setErro("Não deu para preparar a foto. Tente outra.");
    const dados = new FormData();
    dados.set("foto", blob, "foto");
    mandar(dados);
  };

  const mover = (dx: number, dy: number, de = recorte) => {
    const preso = (n: number) => Math.max(-1, Math.min(1, n));
    setRecorte({ ...de, x: preso(de.x + dx), y: preso(de.y + dy) });
  };
  const aoArrastar = (e: PointerEvent<HTMLCanvasElement>) => {
    const inicio = arrasto.current;
    if (!inicio || !imagem) return;
    // Um pixel do dedo é um pixel da foto: ela acompanha o toque.
    const { lado } = areaDoRecorte(imagem.width, imagem.height, inicio.de);
    const escala = lado / e.currentTarget.clientWidth;
    const sobra = (total: number) => Math.max(1, (total - lado) / 2);
    mover((-(e.clientX - inicio.x) * escala) / sobra(imagem.width), (-(e.clientY - inicio.y) * escala) / sobra(imagem.height), inicio.de);
  };
  const aoTeclar = (e: KeyboardEvent) => {
    const para = { ArrowLeft: [-PASSO, 0], ArrowRight: [PASSO, 0], ArrowUp: [0, -PASSO], ArrowDown: [0, PASSO] }[e.key];
    if (!para) return;
    e.preventDefault();
    mover(para[0]!, para[1]!);
  };

  return (
    <>
      <button type="button" className="mudar-foto" onClick={() => abrirFolha(folha)} aria-label={`Mudar a foto de ${nome}`}>
        <Avatar nome={nome} foto={foto} grande />
        <Camera className="icone" aria-hidden />
      </button>
      <Folha id={folha} titulo={`Foto de ${nome}`}>
        <div className="editar-foto">
          {imagem ? (
            <canvas
              ref={tela}
              width={LADO_DA_FOTO}
              height={LADO_DA_FOTO}
              tabIndex={0}
              role="img"
              aria-label="Foto escolhida. Arraste, ou use as setas, para enquadrar."
              onKeyDown={aoTeclar}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                arrasto.current = { x: e.clientX, y: e.clientY, de: recorte };
              }}
              onPointerMove={aoArrastar}
              onPointerUp={() => (arrasto.current = null)}
              onPointerCancel={() => (arrasto.current = null)}
            />
          ) : (
            <Avatar nome={nome} foto={foto} grande />
          )}
          {imagem && (
            <label className="zoom">
              <ZoomIn className="icone" aria-hidden />
              <span className="so-leitor">Aproximar</span>
              <input type="range" min={1} max={4} step={0.05} value={recorte.zoom} onChange={(e) => setRecorte({ ...recorte, zoom: Number(e.target.value) })} />
            </label>
          )}
          <input
            ref={arquivo}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              void escolher(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {erro && (
            <p className="recado erro" role="alert">
              {erro}
            </p>
          )}
          <form
            className="acoes"
            onSubmit={(e) => {
              e.preventDefault();
              void salvar();
            }}
          >
            {imagem && <BotaoEnviar enviando={salvando}>Salvar foto</BotaoEnviar>}
            <button type="button" className={imagem ? "botao claro" : "botao"} onClick={() => arquivo.current?.click()} disabled={salvando}>
              <ImageUp className="icone" aria-hidden />
              {imagem ? "Outra foto" : "Escolher foto"}
            </button>
            {foto && !imagem && (
              <button type="button" className="botao claro" onClick={() => mandar(new FormData())} disabled={salvando}>
                <Trash2 className="icone" aria-hidden />
                Tirar foto
              </button>
            )}
          </form>
        </div>
      </Folha>
    </>
  );
}
