import { useEffect, useRef } from "react";
import { type CampoDaFicha, type GrupoDaFicha, GRUPOS_DA_FICHA } from "@/motor/ficha";

const AVISO = "editar-ficha";

/** Abre a edição de um campo, esteja ele em que parte da ficha estiver. */
export const editarCampo = (campo: CampoDaFicha) => dispatchEvent(new CustomEvent(AVISO, { detail: campo }));

export const grupoDoCampo = (campo: string) => (Object.keys(GRUPOS_DA_FICHA) as GrupoDaFicha[]).find((g) => (GRUPOS_DA_FICHA[g] as readonly string[]).includes(campo));

/** Chama de volta quando alguém pede para editar um campo. */
export function useAoEditar(aoPedir: (campo: CampoDaFicha) => void) {
  const chamar = useRef(aoPedir);
  useEffect(() => {
    chamar.current = aoPedir;
  });
  useEffect(() => {
    const ouvir = (e: Event) => chamar.current((e as CustomEvent<CampoDaFicha>).detail);
    addEventListener(AVISO, ouvir);
    return () => removeEventListener(AVISO, ouvir);
  }, []);
}
