"use client";

import { AlarmClock, Bell, CalendarCheck, CalendarOff, ChevronRight, CircleCheck, Hourglass, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ContagemDosAvisos, montarAvisos, noSelo, paraFalarHoje } from "@/motor/avisos";
import { abrirFolha, Folha } from "./folha";

const ID = "avisos";
const ICONES: Record<keyof ContagemDosAvisos, LucideIcon> = { atrasados: AlarmClock, hoje: CalendarCheck, esfriando: Hourglass, sem_data: CalendarOff };

/** O sino, com quantos clientes têm contato para hoje ou atrasado. Abrir busca os números de novo. */
export function BotaoDeAvisos({ contagem, noMenu = false }: { contagem: ContagemDosAvisos | null; noMenu?: boolean }) {
  const rota = useRouter();
  const total = contagem ? paraFalarHoje(contagem) : 0;
  return (
    <button
      type="button"
      className={noMenu ? "abrir-ajuda" : "sino"}
      data-dica={noMenu ? "Avisos" : undefined}
      aria-haspopup="dialog"
      aria-label={total ? `Avisos: ${total} ${total === 1 ? "cliente" : "clientes"} para falar hoje` : "Avisos"}
      onClick={() => {
        abrirFolha(ID);
        rota.refresh();
      }}
    >
      <Bell className="icone" aria-hidden />
      {noMenu && <span className="rotulo">Avisos</span>}
      {total > 0 && (
        <span className="selo" aria-hidden>
          {noSelo(total)}
        </span>
      )}
    </button>
  );
}

/** RN-39: o que espera por contato. Cada aviso abre a lista já filtrada. */
export function Avisos({ contagem, doTime }: { contagem: ContagemDosAvisos | null; doTime: boolean }) {
  const avisos = contagem ? montarAvisos(contagem) : [];
  return (
    <Folha id={ID} titulo="Avisos" lateral>
      {avisos.length > 0 ? (
        <>
          <p className="suave">{doTime ? "Em todas as carteiras do time." : "Na sua carteira."}</p>
          <ul className="lista-de-avisos">
            {avisos.map(({ situacao, titulo, apoio, href }) => {
              const Icone = ICONES[situacao];
              return (
                <li key={situacao}>
                  <Link href={href} className={`aviso-do-menu aviso-${situacao}`}>
                    <Icone className="icone" aria-hidden />
                    <span>
                      <strong>{titulo}</strong>
                      <small>{apoio}</small>
                    </span>
                    <ChevronRight className="icone" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className="sem-avisos" role="status">
          {contagem && <CircleCheck className="icone" aria-hidden />}
          <p>{contagem ? "Tudo em dia. Nenhum cliente espera por contato." : "Não deu para buscar os avisos agora. Feche e abra de novo."}</p>
        </div>
      )}
    </Folha>
  );
}
