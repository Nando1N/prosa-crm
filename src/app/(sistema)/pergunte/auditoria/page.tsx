import Link from "next/link";
import { carregarAuditoria } from "@/banco/pergunta";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";

export const metadata = { title: "Auditoria do Prosa · Prosa" };

const quando = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** RN-38: o gestor vê o que cada pessoa perguntou ao Prosa, o que ele respondeu e se mudou dados. */
export default async function Auditoria() {
  await exigirGestor();
  const falas = await carregarAuditoria(await bancoDoUsuario());
  return (
    <div className="pagina estreita">
      <Cabecalho
        titulo="O que o time perguntou ao Prosa"
        apoio="As últimas 100 conversas com o Prosa, de todo o time. Ninguém edita nem apaga: é a trilha de auditoria."
        voltar={{ href: "/pergunte", rotulo: "Pergunte ao Prosa" }}
      />
      {falas.length === 0 ? (
        <p className="suave">Ninguém perguntou nada ao Prosa ainda.</p>
      ) : (
        <ol className="auditoria-do-prosa">
          {falas.map((f) => (
            <li key={f.id} className="cartao">
              <p className="auditoria-quem">
                <strong>{f.quem}</strong> <span className="suave">· {quando.format(new Date(f.em))}</span>
                {f.usouIa && <span className="etiqueta">usou a IA</span>}
                {f.mudouDados && <span className="etiqueta">mudou dados</span>}
              </p>
              <p className="auditoria-pergunta">{f.pergunta}</p>
              <p className="auditoria-resposta suave">{f.resposta}</p>
              {f.links.length > 0 && (
                <p className="chat-links">
                  {f.links.slice(0, 3).map((l) => (
                    <Link key={l.href + l.rotulo} href={l.href} className="botao pequeno claro">
                      {l.rotulo}
                    </Link>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
