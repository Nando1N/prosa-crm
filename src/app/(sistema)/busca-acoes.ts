"use server";

import { buscarLista } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import type { ClienteAchado } from "@/componentes/busca-rapida";
import { lerFiltros, veiculoDaLinha } from "@/motor/lista-de-clientes";
import { formatarTelefone } from "@/motor/telefone";

const MAXIMO = 6;

/** A busca rápida: a mesma busca da lista (RN-34), e só o que a RLS deixa quem pede ver. */
export async function buscarClientes(texto: string): Promise<ClienteAchado[]> {
  await exigirPerfil();
  const q = String(texto).trim();
  if (q.length < 2) return [];
  const { clientes } = await buscarLista(await bancoDoUsuario(), { ...lerFiltros({ q }), ordem: "busca", por: MAXIMO });
  return clientes.map((c) => ({
    id: c.id,
    nome: c.nome,
    detalhe: [veiculoDaLinha(c), c.cidade, c.telefone && formatarTelefone(c.telefone)].filter(Boolean).join(" · "),
    etapa: c.etapa,
    temperatura: c.temperatura,
  }));
}
