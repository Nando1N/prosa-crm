"use client";

import { ArrowLeft, ArrowRight, Car, Check, ClipboardCheck, Handshake, Lightbulb, type LucideIcon, Pencil, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type MouseEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { CAMPOS_DA_FICHA, erroAntesDoPasso, lerFormulario, passoDoCampo, PASSOS_DO_CADASTRO } from "@/motor/ficha";
import { Avatar, BotaoEnviar, EtiquetaDaTemperatura } from "./base";
import { CamposDoCliente, CamposDoRelacionamento, CamposDoVeiculo } from "./campos-da-ficha";
import { type Acao, apontarCampo, Formulario } from "./formulario";
import { valorLegivel } from "./valor-legivel";

type Valores = Record<string, string>;
type Tela = { titulo: string; apoio: string; dica: ReactNode; icone: LucideIcon };

const TELAS: Record<(typeof PASSOS_DO_CADASTRO)[number]["id"], Tela> = {
  dados: { titulo: "Dados do cliente", apoio: "Quem é e como falar com ele.", dica: "Só o nome é obrigatório. Com o WhatsApp, a conversa abre num toque.", icone: UserRound },
  veiculo: { titulo: "Veículo", apoio: "O carro que ele quer proteger.", dica: "Com marca, modelo e ano, a ficha consulta o valor FIPE e monta a cotação.", icone: Car },
  relacionamento: { titulo: "Relacionamento", apoio: "Como está a conversa e o que vem depois.", dica: "Com uma data em Quando, o cliente aparece na sua tela Hoje no dia certo.", icone: Handshake },
  revisao: { titulo: "Revisão", apoio: "Confira antes de cadastrar.", dica: "Tudo pode ser mudado depois, na ficha.", icone: ClipboardCheck },
};
const ULTIMO = PASSOS_DO_CADASTRO.length - 1;

/** O que a revisão mostra, com o nome de cada campo. Cidade e UF são ditas juntas. */
const LINHAS: { passo: number; campo: string; rotulo: string }[] = [
  { passo: 0, campo: "nome", rotulo: "Nome" },
  { passo: 0, campo: "telefone", rotulo: "WhatsApp" },
  { passo: 0, campo: "email", rotulo: "E-mail" },
  { passo: 0, campo: "cidade", rotulo: "Cidade" },
  { passo: 0, campo: "origem", rotulo: "De onde veio" },
  { passo: 1, campo: "veiculo", rotulo: "Veículo" },
  { passo: 1, campo: "veiculo_placa", rotulo: "Placa" },
  { passo: 2, campo: "temperatura", rotulo: "Temperatura" },
  { passo: 2, campo: "proximo_passo", rotulo: "Próximo passo" },
  { passo: 2, campo: "proximo_contato_em", rotulo: "Quando" },
  { passo: 2, campo: "objecoes", rotulo: "Objeções" },
  { passo: 2, campo: "interesses", rotulo: "Interesses" },
  { passo: 2, campo: "observacoes", rotulo: "Observações" },
];

function dizer(campo: string, v: Valores): string {
  if (campo === "cidade") return [v.cidade?.trim(), v.uf].filter(Boolean).join("/");
  if (campo === "veiculo") return [v.veiculo_marca, v.veiculo_modelo?.trim(), v.veiculo_ano, v.veiculo_cor?.trim().toLowerCase()].filter(Boolean).join(" ");
  if (campo === "proximo_contato_em") return v[campo] ? `${valorLegivel(campo, v[campo])}${v.proximo_contato_hora ? ` às ${v.proximo_contato_hora}` : ""}` : "";
  if (campo === "objecoes" || campo === "interesses") return (v[campo] ?? "").split(/[\n;]/).map((i) => i.trim()).filter(Boolean).join(", ");
  const valor = v[campo]?.trim() ?? "";
  return valor && ["temperatura", "origem"].includes(campo) ? valorLegivel(campo, valor) : valor;
}

/**
 * O cadastro em quatro passos. É um formulário só: os passos escondidos continuam nele, então
 * voltar não perde nada e quem tem pressa cadastra do primeiro. O endereço guarda o passo, e o
 * botão voltar do navegador volta um passo.
 */
export function CadastroEmPassos({ acao }: { acao: Acao }) {
  const router = useRouter();
  const idDoRecado = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const [passo, setPasso] = useState(0);
  const [valores, setValores] = useState<Valores>({ temperatura: "morno" });
  const [erro, setErro] = useState<string>();
  const [desistindo, setDesistindo] = useState(false);

  const form = () => caixa.current?.querySelector("form") ?? null;
  const ler = () => (form() ? lerFormulario(new FormData(form()!), CAMPOS_DA_FICHA) : valores);
  const sujo = CAMPOS_DA_FICHA.some((c) => (valores[c] ?? "") !== (c === "temperatura" ? "morno" : ""));

  useEffect(() => {
    const aoVoltar = () => {
      setErro(undefined);
      setPasso(Math.max(0, PASSOS_DO_CADASTRO.findIndex((p) => `#${p.id}` === location.hash)));
    };
    addEventListener("popstate", aoVoltar);
    return () => removeEventListener("popstate", aoVoltar);
  }, []);

  const mostrar = (novo: number) => {
    setPasso(novo);
    setDesistindo(false);
    if (novo !== passo) history.pushState(null, "", novo === 0 ? location.pathname : `#${PASSOS_DO_CADASTRO[novo]!.id}`);
    requestAnimationFrame(() => {
      titulo.current?.focus({ preventScroll: true });
      // O passo novo começa do alto: só rola se a trilha saiu da tela.
      if (caixa.current && caixa.current.getBoundingClientRect().top < 0) caixa.current.scrollIntoView();
    });
  };

  /** Só avança quando os passos anteriores estão certos; senão, abre o passo do campo errado. */
  const ir = (novo: number) => {
    const atuais = ler();
    setValores(atuais);
    const problema = novo > passo ? erroAntesDoPasso(atuais, novo) : null;
    setErro(problema?.erro);
    if (!problema) return mostrar(novo);
    const onde = passoDoCampo(problema.campo);
    if (onde !== passo) mostrar(onde);
    requestAnimationFrame(() => requestAnimationFrame(() => apontarCampo(form(), problema.campo, idDoRecado)));
  };

  const cadastrar = (e: MouseEvent) => {
    if (!erroAntesDoPasso(ler(), ULTIMO)) return setErro(undefined);
    e.preventDefault();
    ir(ULTIMO);
  };

  const aoMudar = (e: FormEvent) => {
    // A máscara do telefone termina depois deste aviso.
    queueMicrotask(() => setValores(ler()));
    if (erro && (e.target as HTMLElement).getAttribute("aria-describedby") === idDoRecado) setErro(undefined);
  };

  const atual = TELAS[PASSOS_DO_CADASTRO[passo]!.id];
  const nome = valores.nome?.trim() ?? "";
  const progresso = ((passo + 1) / PASSOS_DO_CADASTRO.length) * 100;

  return (
    <div className="passos" ref={caixa} onInput={aoMudar}>
      <ol className="passos-trilha" aria-label="Passos do cadastro">
        {PASSOS_DO_CADASTRO.map(({ id }, i) => {
          const { titulo: rotulo, icone: Icone } = TELAS[id];
          return (
            <li key={id} data-feito={i < passo || undefined}>
              <button type="button" onClick={() => ir(i)} aria-current={i === passo ? "step" : undefined}>
                <span className="passos-bola">{i < passo ? <Check className="icone" aria-hidden /> : <Icone className="icone" aria-hidden />}</span>
                <span className="passos-nome">{rotulo}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="cartao passos-cartao" aria-labelledby={`${idDoRecado}-titulo`}>
        <header>
          <atual.icone className="icone" aria-hidden />
          <div>
            <h2 id={`${idDoRecado}-titulo`} ref={titulo} tabIndex={-1}>
              {atual.titulo}
            </h2>
            <p className="suave">{atual.apoio}</p>
          </div>
        </header>
        <Formulario
          acao={acao}
          avisarAoSair
          aoErrarCampo={(campo) => setPasso(passoDoCampo(campo))}
          rodape={(enviando) =>
            desistindo ? (
              <div className="passos-rodape" role="alert">
                <p>Descartar o que você escreveu?</p>
                <button type="button" className="botao claro" onClick={() => setDesistindo(false)}>
                  Continuar aqui
                </button>
                <Link className="botao perigo" href="/clientes">
                  Descartar
                </Link>
              </div>
            ) : (
              <div className="passos-rodape">
                {/* O primeiro botão de enviar é o que a tecla Enter aciona. */}
                {passo < ULTIMO && (
                  <button
                    type="submit"
                    className="botao passos-proximo"
                    disabled={enviando}
                    onClick={(e) => {
                      e.preventDefault();
                      ir(passo + 1);
                    }}
                  >
                    Próximo <ArrowRight className="icone" aria-hidden />
                  </button>
                )}
                <button type="button" className="botao claro passos-voltar" onClick={() => (passo > 0 ? ir(passo - 1) : sujo ? setDesistindo(true) : router.push("/clientes"))}>
                  {passo > 0 && <ArrowLeft className="icone" aria-hidden />}
                  {passo > 0 ? "Voltar" : "Cancelar"}
                </button>
                <span className={passo < ULTIMO ? "passos-atalho" : "passos-proximo"} onClickCapture={cadastrar}>
                  <BotaoEnviar enviando={enviando}>{passo < ULTIMO ? "Cadastrar já" : "Cadastrar cliente"}</BotaoEnviar>
                </span>
              </div>
            )
          }
        >
          {[<CamposDoCliente key="c" />, <CamposDoVeiculo key="v" />, <CamposDoRelacionamento key="r" />].map((campos, i) => (
            <div key={i} className="grade-campos" hidden={i !== passo}>
              {campos}
            </div>
          ))}
          {passo === ULTIMO && (
            <dl className="passos-revisao">
              {LINHAS.map(({ passo: onde, campo, rotulo }) => (
                <div key={campo}>
                  <dt>{rotulo}</dt>
                  <dd className={dizer(campo, valores) ? undefined : "suave"}>{dizer(campo, valores) || "Não informado"}</dd>
                  <button type="button" onClick={() => ir(onde)} aria-label={`Mudar ${rotulo.toLowerCase()}`}>
                    <Pencil className="icone" aria-hidden />
                  </button>
                </div>
              ))}
            </dl>
          )}
          {erro && (
            <p className="recado erro" role="alert" id={idDoRecado}>
              {erro}
            </p>
          )}
        </Formulario>
      </section>

      <aside className="passos-lado" aria-label="Resumo do cadastro">
        <div className="cartao">
          <p className="passos-conta">
            <strong>Progresso</strong> Etapa {passo + 1} de {PASSOS_DO_CADASTRO.length}
          </p>
          <div className="passos-barra" aria-hidden>
            <span style={{ width: `${progresso}%` }} />
          </div>
          <div className="passos-ficha">
            {nome ? <Avatar nome={nome} /> : <span className="avatar"><UserRound className="icone" aria-hidden /></span>}
            <div>
              <strong>{nome || "Cliente novo"}</strong>
              <span className="suave">{dizer("veiculo", valores) || "Sem veículo ainda"}</span>
            </div>
            <EtiquetaDaTemperatura temperatura={valores.temperatura ?? "morno"} />
          </div>
        </div>
        <p className="cartao passos-dica">
          <Lightbulb className="icone" aria-hidden />
          <span>{atual.dica}</span>
        </p>
      </aside>
    </div>
  );
}
