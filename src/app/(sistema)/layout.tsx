import Link from "next/link";
import { contarAvisos } from "@/banco/clientes";
import { carregarAvisoDaCota } from "@/banco/cota";
import { limiteDiario } from "@/banco/leitura";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { iaConfigurada } from "@/ia/gemini";
import { Ajuda } from "@/componentes/ajuda";
import { AvisoDaCota } from "@/componentes/aviso-da-cota";
import { BotaoDoProsa } from "@/componentes/botao-do-prosa";
import { ajuda } from "@/motor/pergunta";
import { mandarPrintAoProsa, meuHistorico, perguntarAoProsa } from "./pergunte/acoes";
import { SUGESTOES_DO_PROSA } from "./pergunte/sugestoes";
import { Avisos, BotaoDeAvisos } from "@/componentes/avisos";
import { BotaoDeBusca, BuscaRapida } from "@/componentes/busca-rapida";
import { Conta } from "@/componentes/conta";
import { Logo } from "@/componentes/marca";
import { type ItemDoMenu, Navegacao } from "@/componentes/menu";
import { paraCuidarHoje } from "@/motor/avisos";
import { buscarClientes } from "./busca-acoes";
import { sair } from "../entrar/acoes";

const DO_CONSULTOR: ItemDoMenu[] = [
  { href: "/", rotulo: "Hoje", icone: "hoje" },
  { href: "/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/funil", rotulo: "Funil", icone: "funil" },
  { href: "/pergunte", rotulo: "Pergunte", icone: "pergunte" },
  { href: "/desempenho", rotulo: "Desempenho", icone: "time", naConta: true },
];
const DO_GESTOR: ItemDoMenu[] = [
  { href: "/time", rotulo: "Painel", icone: "time" },
  { href: "/clientes", rotulo: "Clientes", icone: "clientes" },
  { href: "/funil", rotulo: "Funil", icone: "funil" },
  { href: "/pergunte", rotulo: "Pergunte", icone: "pergunte" },
  { href: "/pessoas", rotulo: "Pessoas", icone: "pessoas" },
  { href: "/ajustes", rotulo: "Ajustes", icone: "ajustes", naConta: true },
];

export default async function Sistema({ children }: LayoutProps<"/">) {
  const perfil = await exigirPerfil();
  const gestor = perfil.papel === "gestor";
  const papel = gestor ? "Gestor" : "Consultor";
  const banco = await bancoDoUsuario();
  const [aviso, contagem] = await Promise.all([carregarAvisoDaCota(banco, { limite: limiteDiario(), ligada: iaConfigurada() }), contarAvisos(banco)]);
  const telas = gestor ? DO_GESTOR : DO_CONSULTOR.map((t) => (t.href === "/" && contagem ? { ...t, contador: { total: paraCuidarHoje(contagem), diz: "para cuidar" } } : t));
  const pessoa = { nome: perfil.nome, foto: perfil.foto, papel, sair };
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
          <BotaoDeAvisos contagem={contagem} />
          <Conta {...pessoa} compacta telas={telas.filter((t) => t.naConta)} />
        </div>
      </header>
      <Navegacao itens={telas} comMais={!gestor} sino={<BotaoDeAvisos contagem={contagem} noMenu />} conta={<Conta {...pessoa} />} />
      <BuscaRapida telas={[...telas, { href: "/perfil", rotulo: "Meu perfil" }]} comNovo={!gestor} buscar={buscarClientes} />
      <Avisos contagem={contagem} doTime={gestor} />
      <Ajuda telas={telas} />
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
