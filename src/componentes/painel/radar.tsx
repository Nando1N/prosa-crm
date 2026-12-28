import { Banknote, CalendarX2, Flame, type LucideIcon, MessageCircleQuestion, Target, TrafficCone } from "lucide-react";
import Link from "next/link";
import type { AvisoDoTime, TipoDeAvisoDoTime } from "@/motor/radar-do-time";
import { Cartao } from "../base";

const ICONE: Record<TipoDeAvisoDoTime, LucideIcon> = {
  meta: Target,
  quentes: Flame,
  atrasados: CalendarX2,
  cotacoes: Banknote,
  gargalo: TrafficCone,
  objecao: MessageCircleQuestion,
};

/** RN-33: o que pede a atenção do gestor hoje, com a prova e o próximo passo. */
export function RadarDoTime({ avisos, consultorId }: { avisos: AvisoDoTime[]; consultorId?: string }) {
  return (
    <Cartao titulo="Radar Prosa" classe="radar">
      {avisos.length === 0 ? (
        <p className="suave">Nada pede atenção agora. Carteira em dia.</p>
      ) : (
        <ul className="radar-lista radar-do-time">
          {avisos.map((a) => {
            const Icone = ICONE[a.tipo];
            return (
              <li key={a.tipo} className={a.grave ? "radar-item grave" : "radar-item"}>
                <Icone className="icone" aria-hidden />
                <div>
                  <strong>{a.titulo}</strong>
                  <p>{a.prova}</p>
                  <Link className="radar-acao" href={consultorId ? `${a.acao.href}&consultor=${consultorId}` : a.acao.href}>
                    {a.acao.rotulo}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Cartao>
  );
}
