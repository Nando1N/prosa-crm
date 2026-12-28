import { ESTADOS, MARCAS } from "@/motor/estados";
import { EntradaComMascara } from "./entradas";
import { Escolha } from "./escolha";
import { Campo } from "./formulario";
import { OPCOES_DE_TEMPERATURA } from "./icones-do-funil";

export type ValoresDaFicha = {
  nome?: string | null;
  telefone?: string | null;
  cidade?: string | null;
  uf?: string | null;
  veiculo_marca?: string | null;
  veiculo_modelo?: string | null;
  veiculo_ano?: number | null;
  temperatura?: string | null;
  proximo_passo?: string | null;
  proximo_contato_em?: string | null;
  objecoes?: string[] | null;
  interesses?: string[] | null;
};

type Props = { valores?: ValoresDaFicha; telefoneFormatado?: string };

/** Os campos da ficha, os mesmos no cadastro em passos e na edição. */
export function CamposDaFicha(props: Props) {
  return (
    <div className="grade-campos">
      <CamposDoCliente {...props} />
      <CamposDoVeiculo {...props} />
      <CamposDoRelacionamento {...props} />
    </div>
  );
}

export function CamposDoCliente({ valores = {}, telefoneFormatado }: Props) {
  return (
    <>
      <Campo rotulo="Nome" classe="largo">
        <input name="nome" defaultValue={valores.nome ?? ""} required maxLength={80} autoComplete="off" />
      </Campo>
      <Campo rotulo="WhatsApp" dica="Com DDD. Opcional.">
        <EntradaComMascara mascara="telefone" name="telefone" defaultValue={telefoneFormatado ?? ""} placeholder="(11) 98765-4321" />
      </Campo>
      <Campo rotulo="Cidade">
        <input name="cidade" defaultValue={valores.cidade ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="UF">
        <Escolha rotulo="UF" name="uf" opcoes={[{ id: "", nome: "Sem UF" }, ...ESTADOS.map((id) => ({ id, nome: id }))]} valorInicial={valores.uf ?? ""} />
      </Campo>
    </>
  );
}

export function CamposDoVeiculo({ valores = {} }: Props) {
  return (
    <>
      <Campo rotulo="Marca do veículo">
        <Escolha rotulo="Marca do veículo" name="veiculo_marca" livre opcoes={[{ id: "", nome: "Sem marca" }, ...MARCAS.map((id) => ({ id, nome: id }))]} valorInicial={valores.veiculo_marca ?? ""} />
      </Campo>
      <Campo rotulo="Modelo">
        <input name="veiculo_modelo" defaultValue={valores.veiculo_modelo ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="Ano">
        <EntradaComMascara mascara="ano" name="veiculo_ano" defaultValue={valores.veiculo_ano ?? ""} placeholder="2019" />
      </Campo>
    </>
  );
}

export function CamposDoRelacionamento({ valores = {} }: Props) {
  return (
    <>
      <Campo rotulo="Próximo passo" classe="largo">
        <input name="proximo_passo" defaultValue={valores.proximo_passo ?? ""} maxLength={160} placeholder="Ex.: Ligar para mostrar a cotação" />
      </Campo>
      <Campo rotulo="Quando">
        <input name="proximo_contato_em" type="date" defaultValue={valores.proximo_contato_em ?? ""} />
      </Campo>
      <Campo rotulo="Temperatura">
        <Escolha rotulo="Temperatura" name="temperatura" opcoes={OPCOES_DE_TEMPERATURA} valorInicial={valores.temperatura ?? "morno"} />
      </Campo>
      <Campo rotulo="Objeções" dica="Uma por linha." classe="largo">
        <textarea name="objecoes" rows={2} defaultValue={(valores.objecoes ?? []).join("\n")} />
      </Campo>
      <Campo rotulo="Interesses" dica="Um por linha." classe="largo">
        <textarea name="interesses" rows={2} defaultValue={(valores.interesses ?? []).join("\n")} />
      </Campo>
    </>
  );
}
