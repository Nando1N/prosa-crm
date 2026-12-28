import { LogOut } from "lucide-react";
import Link from "next/link";
import { carregarAvisoDaCota } from "@/banco/cota";
import { limiteDiario } from "@/banco/leitura";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { iaConfigurada } from "@/ia/gemini";
import { AvisoDaCota } from "@/componentes/aviso-da-cota";
import { BotaoDoProsa } from "@/componentes/botao-do-prosa";
import { ajuda } from "@/motor/pergunta";
import { mandarPrintAoProsa, meuHistorico, perguntarAoProsa } from "./pergunte/acoes";
import { SUGESTOES_DO_PROSA } from "./pergunte/sugestoes";
import { Avatar } from "@/componentes/base";
import { BotaoDeBusca, BuscaRapida } from "@/componentes/busca-rapida";
import { Logo } from "@/componentes/marca";
import { type ItemDoMenu, Navegacao } from "@/componentes/menu";
import { buscarClientes } from "./busca-acoes";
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
  { href: "/ajustes", rotulo: "Ajustes", icone: "ajustes" },
];

export default async function Sistema({ children }: LayoutProps<"/">) {
  const perfil = await exigirPerfil();
  const gestor = perfil.papel === "gestor";
  const papel = gestor ? "Gestor" : "Consultor";
  const aviso = await carregarAvisoDaCota(await bancoDoUsuario(), { limite: limiteDiario(), ligada: iaConfigurada() });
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
          <BotaoDeBusca />
          <Link href="/perfil" className="abrir-perfil" aria-label={`Meu perfil: ${perfil.nome}, ${papel}`}>
            <Avatar nome={perfil.nome} />
          </Link>
          <form action={sair}>
            <button className="botao claro pequeno" aria-label="Sair">
              <LogOut className="icone" aria-hidden />
            </button>
          </form>
        </div>
      </header>
      <Navegacao itens={gestor ? DO_GESTOR : DO_CONSULTOR} comMais={!gestor} nome={perfil.nome} papel={papel} sair={sair} />
      <BuscaRapida telas={[...(gestor ? DO_GESTOR : DO_CONSULTOR), { href: "/perfil", rotulo: "Meu perfil" }]} comNovo={!gestor} buscar={buscarClientes} />
      <main id="conteudo">
        <AvisoDaCota aviso={aviso} />
        {children}
      </main>
      <BotaoDoProsa
        acao={perguntarAoProsa}
        acaoPrint={gestor ? undefined : mandarPrintAoProsa}
        historico={meuHistorico}
        boasVindas={ajuda(perfil.papel).texto}
        sugestoes={[...SUGESTOES_DO_PROSA[perfil.papel]]}
      />
    </div>
  );
}
