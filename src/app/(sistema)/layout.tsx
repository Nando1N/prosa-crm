import { exigirPerfil } from "@/banco/sessao";
import { type ItemDoMenu, Menu } from "@/componentes/menu";
import { sair } from "../entrar/acoes";

const DO_CONSULTOR: ItemDoMenu[] = [
  { href: "/", rotulo: "Hoje" },
  { href: "/conversa", rotulo: "Conversa" },
  { href: "/clientes", rotulo: "Clientes" },
  { href: "/funil", rotulo: "Funil" },
];
const DO_GESTOR: ItemDoMenu[] = [
  { href: "/time", rotulo: "Time" },
  { href: "/clientes", rotulo: "Clientes" },
  { href: "/funil", rotulo: "Funil" },
  { href: "/pessoas", rotulo: "Pessoas" },
];

export default async function Sistema({ children }: LayoutProps<"/">) {
  const perfil = await exigirPerfil();
  return (
    <div className="sistema">
      <a className="pular" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="topo">
        <p className="marca">Prosa</p>
        <Menu itens={perfil.papel === "gestor" ? DO_GESTOR : DO_CONSULTOR} />
        <div className="quem">
          <span>
            {perfil.nome}
            <small>{perfil.papel === "gestor" ? "Gestor" : "Consultor"}</small>
          </span>
          <form action={sair}>
            <button className="botao claro pequeno">Sair</button>
          </form>
        </div>
      </header>
      <main id="conteudo">{children}</main>
    </div>
  );
}
