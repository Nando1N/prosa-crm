import { diaEmSaoPaulo } from "./datas";

/**
 * Uma conversa fictícia no formato da exportação do Android, com a data de hoje,
 * para quem avalia o app ver a leitura funcionando sem ter uma conversa real.
 */
export function conversaDeExemplo(nomeDoCliente: string, nomeDoConsultor: string, agora: Date = new Date()): string {
  const cliente = nomeDoCliente.trim().split(/\s+/)[0] || "Cliente";
  const consultor = nomeDoConsultor.trim().split(/\s+/)[0] || "Consultor";
  const [ano, mes, dia] = diaEmSaoPaulo(agora).split("-");
  const data = `${dia}/${mes}/${ano}`;
  const linhas: [string, string, string][] = [
    ["09:12", cliente, `Bom dia, ${consultor}! Vi o anúncio da proteção veicular. Quanto fica pra um HB20 2021?`],
    ["09:15", consultor, `Bom dia, ${cliente}! Para o HB20 2021 fica R$ 179 por mês, com adesão de R$ 300. Tem guincho 24h, carro reserva e rastreador.`],
    ["09:31", cliente, "Achei a adesão um pouco alta. Moro em Sorocaba, o guincho atende aqui?"],
    ["09:33", consultor, "Atende sim, Sorocaba e região. Consigo parcelar a adesão em 3 vezes."],
    ["09:40", cliente, "Parcelado fica melhor. O carro reserva é por quantos dias?"],
    ["09:41", consultor, "São 7 dias por ano."],
    ["09:52", cliente, "Me liga amanhã depois do almoço que eu resolvo com meu marido."],
  ];
  return linhas.map(([hora, autor, texto]) => `${data} ${hora} - ${autor}: ${texto}`).join("\n");
}
