import { TriangleAlert } from "lucide-react";
import type { AvisoDaCota as Aviso } from "@/motor/cota";

/**
 * RN-31: aviso no topo de toda tela quando a cota gratuita da IA acaba.
 * No celular ele mostra duas linhas e abre inteiro em "Ler tudo", para não tomar a tela.
 */
export function AvisoDaCota({ aviso }: { aviso: Aviso | null }) {
  if (!aviso) return null;
  return (
    <div className="recado alerta aviso-da-cota" role="status" data-cota={aviso.tipo}>
      <TriangleAlert className="icone" aria-hidden />
      <input type="checkbox" id="cota-inteira" className="aviso-da-cota-abrir" aria-label="Mostrar o aviso da cota inteiro" />
      <p>
        <strong>{aviso.titulo}</strong> {aviso.texto}
      </p>
      <label htmlFor="cota-inteira" aria-hidden />
    </div>
  );
}
