import { formatarTelefone } from "@/motor/telefone";
import { EntradaComMascara } from "./entradas";
import { type Acao, Campo, Formulario } from "./formulario";

/** Nome e WhatsApp: o mesmo formulário no Perfil e na página da pessoa. */
export function DadosDaPessoa({ acao, pessoa }: { acao: Acao; pessoa: { nome: string; whatsapp: string | null } }) {
  return (
    <Formulario acao={acao}>
      <div className="grade-campos">
        <Campo rotulo="Nome">
          <input name="nome" required minLength={2} maxLength={80} defaultValue={pessoa.nome} autoComplete="off" />
        </Campo>
        <Campo rotulo="WhatsApp" dica="Com DDD. Pode ficar vazio.">
          <EntradaComMascara mascara="telefone" name="whatsapp" placeholder="(11) 98765-4321" defaultValue={pessoa.whatsapp ? formatarTelefone(pessoa.whatsapp) : ""} />
        </Campo>
      </div>
    </Formulario>
  );
}
