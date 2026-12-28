import { carregarFunil } from "@/banco/clientes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirPerfil } from "@/banco/sessao";
import { Cabecalho } from "@/componentes/base";
import { QuadroDoFunil } from "@/componentes/quadro-do-funil";
import { hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { estaEsfriando } from "@/motor/esfriando";
import { mudarEtapa } from "../clientes/acoes";

export const metadata = { title: "Funil · Prosa" };

/** RN-05: as seis etapas em colunas. Fechados e perdidos mostram só os últimos 30 dias. */
export default async function Funil() {
  const [perfil, banco] = await Promise.all([exigirPerfil(), bancoDoUsuario()]);
  const gestor = perfil.papel === "gestor";
  const hoje = hojeEmSaoPaulo();
  const [clientes, pessoas] = await Promise.all([carregarFunil(banco, somarDias(hoje, -30)), gestor ? banco.from("perfis").select("id, nome") : null]);
  const nomes = new Map((pessoas?.data ?? []).map((p) => [p.id, p.nome]));

  return (
    <div className="pagina larga">
      <Cabecalho titulo="Funil" apoio={`${gestor ? "O time todo." : "Os seus clientes."} Fechados e perdidos: últimos 30 dias.`} />
      <QuadroDoFunil
        mudarEtapa={mudarEtapa}
        pessoas={pessoas?.data ?? []}
        clientes={clientes.map((c) => ({
          id: c.id,
          nome: c.nome,
          consultorId: c.consultorId,
          detalhe: [c.veiculo, nomes.get(c.consultorId)].filter(Boolean).join(" · "),
          etapa: c.etapa,
          temperatura: c.temperatura,
          esfriando: estaEsfriando(c, hoje),
        }))}
      />
    </div>
  );
}
