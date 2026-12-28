import type { ReactNode } from "react";
import { ESTADOS, MARCAS } from "@/motor/estados";
import { type GrupoDaFicha, ORIGENS, ROTULO_ORIGEM, ROTULO_USO, USOS } from "@/motor/ficha";
import { formatarPlaca } from "@/motor/placa";
import { formatarTelefone } from "@/motor/telefone";
import { EntradaComMascara } from "./entradas";
import { Escolha } from "./escolha";
import { Campo } from "./formulario";
import { OPCOES_DE_TEMPERATURA } from "./icones-do-funil";

export type ValoresDaFicha = {
  nome?: string | null;
  telefone?: string | null;
  email?: string | null;
  cidade?: string | null;
  uf?: string | null;
  origem?: string | null;
  veiculo_marca?: string | null;
  veiculo_modelo?: string | null;
  veiculo_ano?: number | null;
  veiculo_placa?: string | null;
  veiculo_cor?: string | null;
  veiculo_uso?: string | null;
  temperatura?: string | null;
  proximo_passo?: string | null;
  proximo_contato_em?: string | null;
  proximo_contato_hora?: string | null;
  objecoes?: string[] | null;
  interesses?: string[] | null;
  observacoes?: string | null;
};

type Props = { valores?: ValoresDaFicha };
const CORES = ["Branco", "Preto", "Prata", "Cinza", "Vermelho", "Azul", "Marrom", "Verde", "Amarelo", "Bege"];
const opcoes = (vazio: string, ids: readonly string[], nome: (id: string) => string = (id) => id) => [{ id: "", nome: vazio }, ...ids.map((id) => ({ id, nome: nome(id) }))];

/** Os campos da ficha, os mesmos no cadastro em passos e em cada parte da ficha. */
export function CamposDoCliente({ valores = {} }: Props) {
  return (
    <>
      <Campo rotulo="Nome" classe="largo">
        <input name="nome" defaultValue={valores.nome ?? ""} required maxLength={80} autoComplete="off" />
      </Campo>
      <Campo rotulo="WhatsApp" dica="Com DDD.">
        <EntradaComMascara mascara="telefone" name="telefone" defaultValue={valores.telefone ? formatarTelefone(valores.telefone) : ""} placeholder="(11) 98765-4321" />
      </Campo>
      <Campo rotulo="E-mail">
        <input name="email" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="off" defaultValue={valores.email ?? ""} maxLength={120} placeholder="nome@exemplo.com" />
      </Campo>
      <Campo rotulo="Cidade">
        <input name="cidade" defaultValue={valores.cidade ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="UF">
        <Escolha rotulo="UF" name="uf" opcoes={opcoes("Sem UF", ESTADOS)} valorInicial={valores.uf ?? ""} />
      </Campo>
      <Campo rotulo="De onde veio">
        <Escolha rotulo="De onde veio" name="origem" opcoes={opcoes("Não sei", ORIGENS, (id) => ROTULO_ORIGEM[id as (typeof ORIGENS)[number]])} valorInicial={valores.origem ?? ""} />
      </Campo>
    </>
  );
}

export function CamposDoVeiculo({ valores = {}, completo = true }: Props & { completo?: boolean }) {
  return (
    <>
      <Campo rotulo="Marca do veículo">
        <Escolha rotulo="Marca do veículo" name="veiculo_marca" livre opcoes={opcoes("Sem marca", MARCAS)} valorInicial={valores.veiculo_marca ?? ""} />
      </Campo>
      <Campo rotulo="Modelo">
        <input name="veiculo_modelo" defaultValue={valores.veiculo_modelo ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="Ano">
        <EntradaComMascara mascara="ano" name="veiculo_ano" defaultValue={valores.veiculo_ano ?? ""} placeholder="2019" />
      </Campo>
      <Campo rotulo="Placa">
        <EntradaComMascara mascara="placa" name="veiculo_placa" defaultValue={valores.veiculo_placa ? formatarPlaca(valores.veiculo_placa) : ""} placeholder="ABC1D23" />
      </Campo>
      {completo && (
        <>
          <Campo rotulo="Cor">
            <Escolha rotulo="Cor" name="veiculo_cor" livre opcoes={opcoes("Sem cor", CORES)} valorInicial={valores.veiculo_cor ?? ""} />
          </Campo>
          <Campo rotulo="Uso">
            <Escolha rotulo="Uso" name="veiculo_uso" opcoes={opcoes("Não sei", USOS, (id) => ROTULO_USO[id as (typeof USOS)[number]])} valorInicial={valores.veiculo_uso ?? ""} />
          </Campo>
        </>
      )}
    </>
  );
}

export function CamposDoNegocio({ valores = {} }: Props) {
  return (
    <>
      <Campo rotulo="Temperatura">
        <Escolha rotulo="Temperatura" name="temperatura" opcoes={OPCOES_DE_TEMPERATURA} valorInicial={valores.temperatura ?? "morno"} />
      </Campo>
      <Campo rotulo="Objeções" dica="Uma por linha." classe="largo">
        <textarea name="objecoes" rows={2} defaultValue={(valores.objecoes ?? []).join("\n")} />
      </Campo>
      <Campo rotulo="Interesses" dica="Um por linha." classe="largo">
        <textarea name="interesses" rows={2} defaultValue={(valores.interesses ?? []).join("\n")} />
      </Campo>
      <Campo rotulo="Observações" classe="largo">
        <textarea name="observacoes" rows={3} maxLength={1000} defaultValue={valores.observacoes ?? ""} placeholder="O que ajuda na próxima conversa" />
      </Campo>
    </>
  );
}

export function CamposDoRetorno({ valores = {} }: Props) {
  return (
    <>
      <Campo rotulo="Próximo passo" classe="largo">
        <input name="proximo_passo" defaultValue={valores.proximo_passo ?? ""} maxLength={160} placeholder="Ex.: Ligar para mostrar a cotação" />
      </Campo>
      <Campo rotulo="Quando">
        <input name="proximo_contato_em" type="date" defaultValue={valores.proximo_contato_em ?? ""} />
      </Campo>
      <Campo rotulo="Hora">
        <input name="proximo_contato_hora" type="time" defaultValue={valores.proximo_contato_hora?.slice(0, 5) ?? ""} />
      </Campo>
    </>
  );
}

/** No cadastro, o retorno e o negócio são um passo só. */
export const CamposDoRelacionamento = () => (
  <>
    <CamposDoRetorno />
    <CamposDoNegocio />
  </>
);

export const CAMPOS_DO_GRUPO: Record<GrupoDaFicha, (p: Props) => ReactNode> = { contato: CamposDoCliente, veiculo: CamposDoVeiculo, negocio: CamposDoNegocio, retorno: CamposDoRetorno };
