import { TriangleAlert } from "lucide-react";
import type { AvisoDaCota as Aviso } from "@/motor/cota";

/** RN-31: aviso no topo de toda tela quando a cota gratuita da IA acaba. */
export function AvisoDaCota({ aviso }: { aviso: Aviso | null }) {
  if (!aviso) return null;
  return (
    <div className="recado alerta aviso-da-cota" role="status" data-cota={aviso.tipo}>
      <TriangleAlert className="icone" aria-hidden />
      <p>
        <strong>{aviso.titulo}</strong> {aviso.texto}
      </p>
    </div>
  );
}
