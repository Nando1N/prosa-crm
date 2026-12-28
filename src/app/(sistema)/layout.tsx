import { LogOut } from "lucide-react";
import Link from "next/link";
import { exigirPerfil } from "@/banco/sessao";
import { iniciais } from "@/componentes/iniciais";
import { Logo } from "@/componentes/marca";
import { type ItemDoMenu, Navegacao } from "@/componentes/menu";
import { sair } from "../entrar/acoes";

const DO_CONSULTOR: ItemDoMenu[] = [
  { href: "/", rotulo: "Hoje", icone: "hoje" },
  { href: "/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/funil", rotulo: "Funil", icone: "funil" },
  { href: "/desempenho", rotulo: "Desempenho", icone: "time" },
];
const DO_GESTOR: ItemDoMenu[] = [
  { href: "/time", rotulo: "Painel", icone: "time" },
  { href: "/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/funil", rotulo: "Funil", icone: "funil" },
  { href: "/pessoas", rotulo: "Pessoas", icone: "pessoas" },
];

export default async function Sistema({ children }: LayoutProps<"/">) {
  const perfil = await exigirPerfil();
  const gestor = perfil.papel === "gestor";
  const papel = gestor ? "Gestor" : "Consultor";
  return (
    <div className="sistema">
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="topo">
        <Link href="/" className="marca" aria-label="prosa., ir para o início">
          <Logo altura={30} />
        </Link>
        <div className="quem">
          <span className="avatar" role="img" title={`${perfil.nome} · ${papel}`} aria-label={`${perfil.nome}, ${papel}`}>
            {iniciais(perfil.nome)}
          </span>
          <form action={sair}>
            <button className="botao claro pequeno" aria-label="Sair">
              <LogOut className="icone" aria-hidden />
            </button>
          </form>
        </div>
      </header>
      <Navegacao itens={gestor ? DO_GESTOR : DO_CONSULTOR} comMais={!gestor} nome={perfil.nome} papel={papel} sair={sair} />
      <main id="conteudo">{children}</main>
    </div>
  );
}
