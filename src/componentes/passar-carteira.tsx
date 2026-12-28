import { type Acao, Campo, Formulario } from "./formulario";

/** Passa os clientes em andamento de uma vez: férias, saída ou carteira cheia demais. */
export function PassarCarteira({ acao, nome, ativos, destinos }: { acao: Acao; nome: string; ativos: number; destinos: { id: string; nome: string }[] }) {
  if (destinos.length === 0) return <p className="suave">Não há outro consultor ativo para receber os clientes.</p>;
  return (
    <Formulario acao={acao} botao="Passar a carteira">
      <Campo rotulo="Novo consultor" dica="Só os clientes em andamento. Fechados e perdidos ficam no histórico desta pessoa.">
        <select name="para" required defaultValue="">
          <option value="" disabled>
            Escolha
          </option>
          {destinos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nome}
            </option>
          ))}
        </select>
      </Campo>
      <label className="confirma">
        <input type="checkbox" required />
        {ativos === 1 ? `Passar o cliente ativo de ${nome}` : `Passar os ${ativos} clientes ativos de ${nome}`}
      </label>
    </Formulario>
  );
}
