import Link from "next/link";
import { redirect } from "next/navigation";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { ETAPAS_ATIVAS, ROTULO_ETAPA, ROTULO_TEMPERATURA } from "@/motor/funil";
import { BotaoWhatsApp } from "@/componentes/botao-whatsapp";
import { mensagemDoDia, montarHoje } from "@/motor/hoje";
import { registrarContato } from "./clientes/acoes";

export const metadata = { title: "Hoje · Prosa" };

export default async function Hoje() {
  const perfil = await exigirPerfil();
  // O gestor começa pelo time; o Hoje é a fila de quem vende.
  if (perfil.papel === "gestor") redirect("/time");
  const banco = await bancoDoUsuario();
  const { data, error } = await banco.from("clientes").select("*").eq("consultor_id", perfil.id).in("etapa", [...ETAPAS_ATIVAS]);
  if (error) throw new Error("Não foi possível carregar os clientes de hoje.");

  const hoje = hojeEmSaoPaulo();
  const secoes = montarHoje((data ?? []).map(paraClienteDoDia), hoje);
  const total = secoes.reduce((n, s) => n + s.itens.length, 0);
  const dataPorExtenso = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <h1>Hoje</h1>
          <p className="suave">
            {dataPorExtenso} · {total === 0 ? "ninguém para chamar" : total === 1 ? "1 cliente para cuidar" : `${total} clientes para cuidar`}
          </p>
        </div>
        <Link className="botao" href="/conversa">
          Trazer conversa
        </Link>
      </header>
      {secoes.length === 0 && (
        <p className="vazio cartao">Nada pendente. Quando um cliente precisar de você, ele aparece aqui, com o motivo.</p>
      )}
      {secoes.map((secao) => (
        <section key={secao.grupo} aria-labelledby={`grupo-${secao.grupo}`} className="grupo">
          <h2 id={`grupo-${secao.grupo}`}>
            {secao.rotulo} <span className="contador">{secao.itens.length}</span>
          </h2>
          <ul className="lista-hoje">
            {secao.itens.map(({ cliente, motivo }) => {
              const mensagem = mensagemDoDia(cliente, secao.grupo, perfil.nome);
              return (
                <li key={cliente.id} className="cartao cliente-hoje">
                  <div className="cliente-hoje-topo">
                    <div>
                      <Link className="nome" href={`/clientes/${cliente.id}`}>
                        <strong>{cliente.nome}</strong>
                      </Link>
                      <p>{motivo}</p>
                    </div>
                    <div className="etiquetas">
                      <span className={`etiqueta temperatura-${cliente.temperatura}`}>{ROTULO_TEMPERATURA[cliente.temperatura]}</span>
                      <span className="etiqueta">{ROTULO_ETAPA[cliente.etapa]}</span>
                    </div>
                  </div>
                  <div className="cliente-hoje-acao">
                    <p className="mensagem-curta" title={mensagem}>
                      <span className="suave">Mensagem pronta: </span>
                      {mensagem}
                    </p>
                    <BotaoWhatsApp telefone={cliente.telefone} mensagem={mensagem} registrar={registrarContato.bind(null, cliente.id)} rotulo="WhatsApp" />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
