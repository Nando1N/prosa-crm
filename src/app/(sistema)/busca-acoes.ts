"use server";

import { carregarLista } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import type { ClienteAchado } from "@/componentes/busca-rapida";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { lerFiltros, listarClientes, semAcento } from "@/motor/lista-de-clientes";
import { formatarTelefone } from "@/motor/telefone";

const MAXIMO = 6;

/** A busca rápida: a mesma regra da lista (RN-34), e só o que a RLS deixa quem pede ver. */
export async function buscarClientes(texto: string): Promise<ClienteAchado[]> {
  await exigirPerfil();
  const q = String(texto).trim();
  if (q.length < 2) return [];
  const { clientes } = listarClientes(await carregarLista(await bancoDoUsuario()), lerFiltros({ q, ordem: "nome" }), hojeEmSaoPaulo());
  // Quem tem o nome começando assim vem antes de quem só tem o trecho no meio.
  const comeca = (nome: string) => Number(` ${semAcento(nome)}`.includes(` ${semAcento(q)}`));
  return clientes.sort((a, b) => comeca(b.nome) - comeca(a.nome)).slice(0, MAXIMO).map((c) => ({
    id: c.id,
    nome: c.nome,
    detalhe: [c.veiculo, c.cidade, c.telefone && formatarTelefone(c.telefone)].filter(Boolean).join(" · "),
    etapa: c.etapa,
    temperatura: c.temperatura,
  }));
}
