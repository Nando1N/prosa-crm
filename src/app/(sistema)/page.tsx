import Link from "next/link";
import { redirect } from "next/navigation";
import { paraClienteDoDia } from "@/banco/clientes";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { ETAPAS_ATIVAS, ROTULO_ETAPA, ROTULO_TEMPERATURA } from "@/motor/funil";
import { BotaoWhatsApp } from "@/componentes/botao-whatsapp";
import { mensagemDoDia, montarHoje } from "@/motor/hoje";
import { numerosDoDia, radarPessoal, saudacao, type TipoAlerta } from "@/motor/radar";
import { AlarmClock, CalendarX2, Flame, Receipt, Target, Users } from "lucide-react";
import { registrarContato } from "./clientes/acoes";

export const metadata = { title: "Hoje · Prosa" };

const ICONE_ALERTA: Record<TipoAlerta, typeof Flame> = {
  atrasados: AlarmClock,
  quente_esfriando: Flame,
  cotacao_sem_retorno: Receipt,
  sem_proximo_passo: CalendarX2,
};

export default async function Hoje() {
  const perfil = await exigirPerfil();
  // O gestor começa pelo time; o Hoje é a fila de quem vende.
  if (perfil.papel === "gestor") redirect("/time");
  const banco = await bancoDoUsuario();
  const hoje = hojeEmSaoPaulo();
  const inicioDoMes = `${hoje.slice(0, 7)}-01T00:00:00-03:00`;
  const [{ data, error }, fechamentos] = await Promise.all([
    banco.from("clientes").select("*").eq("consultor_id", perfil.id).in("etapa", [...ETAPAS_ATIVAS]),
    banco.from("eventos").select("cliente:clientes(consultor_id)").eq("tipo", "etapa").eq("detalhe->>para", "fechado").gte("em", inicioDoMes),
  ]);
  if (error) throw new Error("Não foi possível carregar os clientes de hoje.");

  const clientes = (data ?? []).map(paraClienteDoDia);
  const secoes = montarHoje(clientes, hoje);
  const fechadosNoMes = (fechamentos.data ?? []).filter((f) => f.cliente?.consultor_id === perfil.id).length;
  const numeros = numerosDoDia(clientes, fechadosNoMes, hoje);
  const radar = radarPessoal(clientes, hoje);
  const total = numeros.paraCuidar;
  const primeiroNome = perfil.nome.trim().split(/\s+/)[0];
  const dataPorExtenso = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div>
          <h1>
            {saudacao()}, {primeiroNome}
          </h1>
          <p className="suave">
            Hoje, {dataPorExtenso} · {total === 0 ? "ninguém para chamar" : total === 1 ? "1 cliente para cuidar" : `${total} clientes para cuidar`}
          </p>
        </div>
        <Link className="botao" href="/conversa">
          Trazer conversa
        </Link>
      </header>
      <ul className="numeros-do-dia" aria-label="Seus números">
        <li className="numero">
          <Users className="icone" aria-hidden />
          <strong>{numeros.paraCuidar}</strong>
          <span>para cuidar hoje</span>
        </li>
        <li className="numero">
          <Flame className="icone" aria-hidden />
          <strong>{numeros.quentes}</strong>
          <span>{numeros.quentes === 1 ? "quente na carteira" : "quentes na carteira"}</span>
        </li>
        <li className="numero">
          <Target className="icone" aria-hidden />
          <strong>{numeros.fechadosNoMes}</strong>
          <span>{numeros.fechadosNoMes === 1 ? "fechado no mês" : "fechados no mês"}</span>
        </li>
      </ul>
      {radar.length > 0 && (
        <section aria-labelledby="titulo-radar" className="cartao radar">
          <h2 id="titulo-radar">Radar</h2>
          <ul className="radar-lista">
            {radar.map((alerta) => {
              const Icone = ICONE_ALERTA[alerta.tipo];
              return (
                <li key={alerta.tipo} className={`radar-item radar-item-${alerta.tipo}`}>
                  <Icone className="icone" aria-hidden />
                  <div>
                    <strong>{alerta.titulo}</strong>
                    <p>{alerta.porque}</p>
                    <p className="radar-item-clientes">
                      {alerta.clientes.slice(0, 3).map((c) => (
                        <Link key={c.id} href={`/clientes/${c.id}`}>
                          {c.nome}
                        </Link>
                      ))}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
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
