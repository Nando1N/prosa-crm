"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

const assinar = (avisar: () => void) => {
  window.addEventListener("online", avisar);
  window.addEventListener("offline", avisar);
  return () => {
    window.removeEventListener("online", avisar);
    window.removeEventListener("offline", avisar);
  };
};

/** Diz na hora que a internet caiu, antes de a pessoa tentar salvar. */
export function SemConexao() {
  const conectado = useSyncExternalStore(
    assinar,
    () => navigator.onLine,
    () => true,
  );
  if (conectado) return null;
  return (
    <p className="sem-conexao" role="status">
      <WifiOff className="icone" aria-hidden />
      Sem internet. O que você salvar agora não vai.
    </p>
  );
}
