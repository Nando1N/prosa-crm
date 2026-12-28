import { CalendarCheck, CalendarOff, Flame, Handshake, type LucideIcon, Snowflake, Users } from "lucide-react";
import Link from "next/link";
import { enderecoDaLista, type FiltrosDaLista, INDICADORES, type Indicadores, indicadorAceso } from "@/motor/lista-de-clientes";

const ICONES: Partial<Record<keyof Indicadores, LucideIcon>> = { total: Users, hoje: CalendarCheck, semData: CalendarOff, quentes: Flame, negociando: Handshake, frios: Snowflake };

/** Os números da carteira. Tocar num deles filtra a lista; tocar de novo volta para todos. */
export function NumerosDaCarteira({ numeros, filtros }: { numeros: Indicadores; filtros: FiltrosDaLista }) {
  const aceso = indicadorAceso(filtros);
  const apoio: Partial<Record<keyof Indicadores, string>> = {
    total: numeros.novosNoMes ? `${numeros.novosNoMes} ${numeros.novosNoMes === 1 ? "novo" : "novos"} no mês` : undefined,
    hoje: numeros.atrasados ? `${numeros.atrasados} ${numeros.atrasados === 1 ? "atrasado" : "atrasados"}` : undefined,
  };
  return (
    <ul className="indicadores" aria-label="Números da carteira">
      {INDICADORES.map(({ id, rotulo, filtro }) => {
        const Icone = ICONES[id] ?? Users;
        const marcado = id === aceso;
        return (
          <li key={id}>
            <Link
              href={enderecoDaLista({ ...(marcado ? {} : filtro), ordem: filtros.ordem, por: filtros.por })}
              className={`indicador indicador-${id}`}
              aria-current={marcado ? "true" : undefined}
              scroll={false}
            >
              <Icone className="icone" aria-hidden />
              <strong>{numeros[id].toLocaleString("pt-BR")}</strong>
              <span>{rotulo}</span>
              {apoio[id] && <small>{apoio[id]}</small>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
