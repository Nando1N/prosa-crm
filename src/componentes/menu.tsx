"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemDoMenu = { href: string; rotulo: string };

/** O menu do perfil. A página atual fica marcada para leitor de tela e para quem vê. */
export function Menu({ itens }: { itens: ItemDoMenu[] }) {
  const caminho = usePathname();
  return (
    <nav aria-label="Principal" className="menu">
      <ul>
        {itens.map((item) => {
          const atual = item.href === "/" ? caminho === "/" : caminho.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={atual ? "page" : undefined}>
                {item.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
