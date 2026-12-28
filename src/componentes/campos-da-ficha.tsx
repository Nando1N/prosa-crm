import { ESTADOS, MARCAS } from "@/motor/estados";
import { EntradaComMascara } from "./entradas";
import { Campo } from "./formulario";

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

/** Os campos da ficha, os mesmos no cadastro e na edição. */
export function CamposDaFicha({ valores = {}, telefoneFormatado }: { valores?: ValoresDaFicha; telefoneFormatado?: string }) {
  return (
    <div className="grade-campos">
      <Campo rotulo="Nome" classe="largo">
        <input name="nome" defaultValue={valores.nome ?? ""} required maxLength={80} autoComplete="off" />
      </Campo>
      <Campo rotulo="WhatsApp" dica="Com DDD. Opcional.">
        <EntradaComMascara mascara="telefone" name="telefone" defaultValue={telefoneFormatado ?? ""} placeholder="(11) 98765-4321" />
      </Campo>
      <Campo rotulo="Temperatura">
        <select name="temperatura" defaultValue={valores.temperatura ?? "morno"}>
          <option value="quente">Quente</option>
          <option value="morno">Morno</option>
          <option value="frio">Frio</option>
        </select>
      </Campo>
      <Campo rotulo="Cidade">
        <input name="cidade" defaultValue={valores.cidade ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="UF">
        <select name="uf" defaultValue={valores.uf ?? ""}>
          <option value="">Escolha</option>
          {ESTADOS.map((uf) => (
            <option key={uf}>{uf}</option>
          ))}
        </select>
      </Campo>
      <Campo rotulo="Marca do veículo">
        <input name="veiculo_marca" defaultValue={valores.veiculo_marca ?? ""} maxLength={80} list="marcas" autoComplete="off" />
        <datalist id="marcas">
          {MARCAS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </Campo>
      <Campo rotulo="Modelo">
        <input name="veiculo_modelo" defaultValue={valores.veiculo_modelo ?? ""} maxLength={80} />
      </Campo>
      <Campo rotulo="Ano">
        <EntradaComMascara mascara="ano" name="veiculo_ano" defaultValue={valores.veiculo_ano ?? ""} placeholder="2019" />
      </Campo>
      <Campo rotulo="Próximo passo" classe="largo">
        <input name="proximo_passo" defaultValue={valores.proximo_passo ?? ""} maxLength={160} placeholder="Ex.: Ligar para mostrar a cotação" />
      </Campo>
      <Campo rotulo="Quando">
        <input name="proximo_contato_em" type="date" defaultValue={valores.proximo_contato_em ?? ""} />
      </Campo>
      <Campo rotulo="Objeções" dica="Uma por linha." classe="largo">
        <textarea name="objecoes" rows={2} defaultValue={(valores.objecoes ?? []).join("\n")} />
      </Campo>
      <Campo rotulo="Interesses" dica="Um por linha." classe="largo">
        <textarea name="interesses" rows={2} defaultValue={(valores.interesses ?? []).join("\n")} />
      </Campo>
    </div>
  );
}
