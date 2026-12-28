import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { carregarPessoas } from "@/banco/pessoas";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Avatar, Cabecalho, Cartao } from "@/componentes/base";
import { CriarPessoa } from "@/componentes/criar-pessoa";
import { formatarTelefone } from "@/motor/telefone";
import { criarConsultor } from "./acoes";

export const metadata = { title: "Pessoas · Prosa" };

/** RN-03 e RN-35: quem tem acesso. Cada pessoa abre os números, os dados e o acesso dela. */
export default async function Pessoas() {
  await exigirGestor();
  const pessoas = await carregarPessoas(await bancoDoUsuario());
  return (
    <div className="pagina">
      <Cabecalho titulo="Pessoas" apoio="Toque em alguém para ver os números e cuidar do acesso." />
      <div className="com-lado">
      <ul className="lista-clientes" aria-label="Time">
        {pessoas.map((p) => (
          <li key={p.id}>
            <Link href={`/pessoas/${p.id}`} className="cliente-linha pessoa">
              <Avatar nome={p.nome} />
              <div>
                <strong>{p.nome}</strong>
                <p className="suave">
                  {p.papel === "gestor" ? "Gestor" : p.ativos === 1 ? "1 cliente ativo" : `${p.ativos} clientes ativos`}
                  {p.whatsapp && (
                    <>
                      {" · "}
                      <span className="telefone">{formatarTelefone(p.whatsapp)}</span>
                    </>
                  )}
                </p>
              </div>
              {!p.ativo && <span className="etiqueta alerta-etiqueta">Desativado</span>}
              <ChevronRight className="icone" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Cartao titulo="Novo consultor">
        <CriarPessoa acao={criarConsultor} />
      </Cartao>
      </div>
    </div>
  );
}
