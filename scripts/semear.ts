/**
 * Dados de exemplo do Prosa: um gestor, três consultores, 40 clientes fictícios de hoje
 * e 60 já decididos nos últimos 90 dias (para os painéis),
 * com conversas já lidas. Roda com `npm run semear` e pode ser repetido:
 * apaga só as pessoas com e-mail @prosa.test e tudo o que é delas.
 *
 * As datas são relativas ao dia em que roda, para o Hoje sempre ter o que mostrar.
 * As leituras daqui são marcadas como "exemplo": não foram feitas pela IA.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/banco/tipos";
import { hojeEmSaoPaulo, somarDias } from "../src/motor/datas";
import { comApresentacao, textoDePassagemComFipe } from "../src/motor/assistente";
import { imprimir } from "../src/motor/impressao";
import { separarMensagens } from "../src/motor/whatsapp";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
if (!url || !chave) throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local.");
const banco = createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const HOJE = hojeEmSaoPaulo();
const dia = (n: number) => somarDias(HOJE, n);
const instante = (n: number, hora: string) => `${dia(n)}T${hora}:00-03:00`;
const ddmmaaaa = (n: number) => dia(n).split("-").reverse().join("/");

type Pessoa = "helena" | "rafael" | "bianca" | "diego";
type Fala = [dias: number, hora: string, quem: "c" | "v", texto: string];

type Exemplo = {
  de: Exclude<Pessoa, "helena">;
  nome: string;
  tel?: string;
  cidade?: string;
  uf?: string;
  carro?: [marca: string, modelo: string, ano: number];
  etapa: Database["public"]["Tables"]["clientes"]["Row"]["etapa"];
  temp: "quente" | "morno" | "frio";
  criado: number;
  passo?: string;
  quando?: number;
  resumo?: string;
  objecoes?: string[];
  interesses?: string[];
  sugerida?: string;
  perda?: "preco" | "ja_tem_protecao" | "sem_resposta" | "desistiu" | "fora_do_perfil";
  conversa?: Fala[];
  /** Mudança que a "leitura" deixou esperando confirmação, para a demonstração. */
  pendente?: { campo: string; valor: unknown; trecho: string; motivo: string };
};

const PESSOAS: Record<Pessoa, { nome: string; papel: "gestor" | "consultor"; whatsapp: string; genero: "feminino" | "masculino" }> = {
  helena: { nome: "Helena Moraes", papel: "gestor", whatsapp: "+5511900000001", genero: "feminino" },
  rafael: { nome: "Rafael Souza", papel: "consultor", whatsapp: "+5511900000002", genero: "masculino" },
  bianca: { nome: "Bianca Lopes", papel: "consultor", whatsapp: "+5511900000003", genero: "feminino" },
  diego: { nome: "Diego Martins", papel: "consultor", whatsapp: "+5511900000004", genero: "masculino" },
};

const tel = (n: number) => `+5511900${String(n).padStart(6, "0")}`;

const EXEMPLOS: Exemplo[] = [
  // Rafael: um cliente para cada grupo do Hoje.
  {
    de: "rafael", nome: "Marcos Lima", tel: tel(101), cidade: "Campinas", uf: "SP", carro: ["Chevrolet", "Onix", 2019],
    etapa: "cotacao_enviada", temp: "morno", criado: -9, passo: "Ligar para mostrar a diferença para o seguro", quando: -2,
    resumo: "Quer proteção para um Onix 2019. Achou a mensalidade cara perto do seguro que cotou.",
    objecoes: ["Mensalidade cara perto do seguro"], interesses: ["Carro reserva", "Guincho 24h"],
    sugerida: "Oi, Marcos! Combinamos de falar sobre a cotação do Onix. Posso te mostrar em 2 minutos o que a proteção cobre a mais que o seguro?",
    conversa: [
      [-5, "09:14", "v", "Bom dia, Marcos! Aqui é o Rafael, da proteção veicular. Vi que você pediu cotação pro Onix 2019."],
      [-5, "09:20", "c", "Bom dia. Pedi sim, quanto fica?"],
      [-5, "09:31", "v", "Fica R$ 189,90 por mês, com carro reserva e guincho 24h."],
      [-4, "10:02", "c", "Achei meio salgado, a Porto me fez 160 no seguro"],
      [-4, "10:05", "v", "Entendo! Posso te ligar pra mostrar a diferença?"],
      [-4, "10:07", "c", "Pode me chamar daqui uns dias que eu vejo com calma"],
    ],
  },
  {
    de: "rafael", nome: "Dona Cida Ferreira", tel: tel(102), cidade: "Jundiaí", uf: "SP", carro: ["Fiat", "Uno", 2012],
    etapa: "negociando", temp: "quente", criado: -12, passo: "Mandar o link da vistoria", quando: -1,
    resumo: "Quer fechar a proteção do Uno 2012. Pediu o link da vistoria e prefere pagar no boleto.",
    interesses: ["Pagamento no boleto"], sugerida: "Boa tarde, Dona Cida! Segue o link da vistoria do Uno. Leva uns 10 minutinhos pelo celular.",
    conversa: [
      [-3, "14:03", "c", "Boa tarde moço, é sobre a proteção do Fiat Uno"],
      [-3, "14:05", "v", "Boa tarde, Dona Cida! Qual o ano do carro?"],
      [-3, "14:06", "c", "2012\nmas ele é bem cuidado viu"],
      [-2, "11:10", "v", "Para o Uno 2012 fica R$ 119,90 por mês"],
      [-2, "11:40", "c", "Gostei. Pode mandar a vistoria que eu faço. Prefiro boleto"],
    ],
  },
  {
    de: "rafael", nome: "Juliana Prado", tel: tel(103), cidade: "São Paulo", uf: "SP", carro: ["Hyundai", "HB20", 2021],
    etapa: "cotacao_enviada", temp: "quente", criado: -6, passo: "Retornar depois de ela falar com o marido", quando: 0,
    resumo: "Gostou da cotação do HB20 2021. Vai conversar com o marido e responder hoje.",
    interesses: ["Proteção contra roubo"], sugerida: "Oi, Juliana! Tudo bem? Conseguiu ver com seu marido a cotação do HB20?",
    conversa: [
      [-2, "16:40", "v", "Oi Juliana, tudo bem? Conseguiu ver a cotação do HB20?"],
      [-2, "16:52", "c", "Vi sim!"],
      [-2, "16:52", "c", `Vou falar com meu marido e te respondo dia ${ddmmaaaa(0).slice(0, 5)}`],
      [-2, "16:53", "v", "Combinado! Te chamo então 😊"],
    ],
  },
  {
    de: "rafael", nome: "Paulo Henrique Santos", tel: tel(104), cidade: "Guarulhos", uf: "SP", carro: ["Volkswagen", "Gol", 2016],
    etapa: "conversando", temp: "morno", criado: -4, passo: "Ligar às 15h para cotar o Gol", quando: 0,
    resumo: "Pediu cotação para um Gol 2016 usado no trabalho. Prefere ligação.", interesses: ["Uso para trabalho"],
    sugerida: "Oi, Paulo! Combinamos de falar às 15h sobre a proteção do Gol. Posso te ligar?",
    conversa: [
      [-1, "18:20", "c", "Boa noite, queria saber da proteção pro meu Gol 2016"],
      [-1, "18:25", "v", "Boa noite, Paulo! Uso pessoal ou trabalho?"],
      [-1, "18:30", "c", "Trabalho, faço entrega. Me liga amanhã às 15h que eu explico melhor"],
    ],
  },
  {
    de: "rafael", nome: "Fernanda Costa", tel: tel(105), cidade: "Osasco", uf: "SP", carro: ["Renault", "Kwid", 2022],
    etapa: "negociando", temp: "quente", criado: -8, passo: "Confirmar a data da adesão", quando: 0,
    resumo: "Topou a proteção do Kwid 2022. Falta confirmar a data da adesão e mandar o contrato.",
    sugerida: "Oi, Fernanda! Vamos confirmar a data da adesão do Kwid? Já deixo o contrato pronto.",
    conversa: [
      [-1, "09:00", "v", "Bom dia, Fernanda! Conseguiu ver a proposta do Kwid?"],
      [-1, "09:40", "c", "Fechado, pode mandar o contrato que eu assino"],
    ],
    pendente: { campo: "etapa", valor: "fechado", trecho: "Fechado, pode mandar o contrato que eu assino", motivo: "A IA nunca fecha uma venda sozinha" },
  },
  {
    de: "rafael", nome: "Carlos Eduardo Ribeiro", tel: tel(106), cidade: "Santo André", uf: "SP", carro: ["Toyota", "Corolla", 2018],
    etapa: "cotacao_enviada", temp: "morno", criado: -10,
    resumo: "Recebeu a cotação do Corolla 2018 e não respondeu mais.", objecoes: ["Desconfia de associação"],
    sugerida: "Oi, Carlos! Ficou alguma dúvida sobre a proteção do Corolla? Posso te mandar como funciona o rateio.",
    conversa: [
      [-5, "10:00", "v", "Carlos, segue a cotação do Corolla 2018: R$ 239,90 por mês."],
      [-5, "10:30", "c", "Associação é seguro mesmo? Tenho medo de não pagarem"],
      [-5, "10:35", "v", "Entendo a dúvida! Posso te mandar como funciona?"],
    ],
  },
  {
    de: "rafael", nome: "Aline Barbosa", tel: tel(107), cidade: "Sorocaba", uf: "SP", carro: ["Honda", "Fit", 2015],
    etapa: "conversando", temp: "morno", criado: -9,
    resumo: "Perguntou o preço para o Fit 2015 e sumiu.", sugerida: "Oi, Aline! Ainda quer a cotação do Fit? Consigo te mandar hoje.",
    conversa: [
      [-6, "19:00", "c", "Oi, quanto fica pro Honda Fit 2015?"],
      [-6, "19:10", "v", "Oi, Aline! Fica em torno de R$ 149,90. Quer que eu monte a cotação?"],
    ],
  },
  {
    de: "rafael", nome: "Roberto Alves", tel: tel(108), cidade: "Mogi das Cruzes", uf: "SP", carro: ["Ford", "Ka", 2017],
    etapa: "negociando", temp: "quente", criado: -14,
    resumo: "Negociando a adesão do Ka 2017. Pediu desconto na primeira mensalidade.", objecoes: ["Quer desconto na adesão"],
    sugerida: "Oi, Roberto! Consegui uma condição para a adesão do Ka. Posso te passar?",
    conversa: [
      [-4, "12:00", "c", "Se tiver desconto na adesão eu fecho"],
      [-4, "12:10", "v", "Vou ver com a gerência e te falo!"],
    ],
  },
  { de: "rafael", nome: "Lucas Teixeira", tel: tel(109), etapa: "novo", temp: "morno", criado: 0, sugerida: "Oi, Lucas! Aqui é o Rafael, da proteção veicular. Vi seu pedido de cotação. Qual é o carro?" },
  { de: "rafael", nome: "Patrícia Gomes", tel: tel(110), cidade: "Campinas", uf: "SP", etapa: "novo", temp: "morno", criado: 0, sugerida: "Oi, Patrícia! Tudo bem? Vi seu interesse na proteção. Qual carro você quer proteger?" },
  {
    de: "rafael", nome: "Thiago Rocha", tel: tel(111), cidade: "Barueri", uf: "SP", carro: ["Jeep", "Renegade", 2020],
    etapa: "conversando", temp: "frio", criado: -3,
    resumo: "Está só pesquisando preço para o Renegade 2020.", sugerida: "Oi, Thiago! Quando quiser, te mando a cotação do Renegade sem compromisso.",
    conversa: [
      [-1, "20:00", "c", "Só pesquisando por enquanto, quanto fica um Renegade 2020?"],
      [-1, "20:15", "v", "Te mando uma estimativa! Uso diário?"],
    ],
  },
  {
    de: "rafael", nome: "Vanessa Moreira", tel: tel(112), cidade: "São Paulo", uf: "SP", carro: ["Nissan", "Kicks", 2023],
    etapa: "cotacao_enviada", temp: "morno", criado: -5, passo: "Mandar comparação com o seguro", quando: 3,
    resumo: "Recebeu a cotação do Kicks 2023 e pediu comparação com o seguro atual.",
    conversa: [
      [-1, "15:00", "v", "Vanessa, segue a cotação do Kicks."],
      [-1, "15:20", "c", "Me manda uma comparação com meu seguro que vence mês que vem?"],
    ],
  },
  {
    de: "rafael", nome: "Gustavo Pereira", tel: tel(113), cidade: "Taboão da Serra", uf: "SP", carro: ["Fiat", "Argo", 2022],
    etapa: "conversando", temp: "quente", criado: -2, passo: "Fazer a cotação do Argo", quando: 1,
    resumo: "Quer proteção para o Argo 2022 que acabou de comprar.", interesses: ["Proteção para carro novo"],
    conversa: [[-1, "11:00", "c", "Comprei um Argo 2022 essa semana, quero proteger logo. Amanhã você me manda a cotação?"]],
  },
  {
    de: "rafael", nome: "Sandra Nunes", tel: tel(114), cidade: "Diadema", uf: "SP", carro: ["Chevrolet", "Prisma", 2014],
    etapa: "fechado", temp: "quente", criado: -20, resumo: "Fechou a proteção do Prisma 2014.",
    conversa: [[-7, "10:00", "c", "Pode fazer, quero a proteção do Prisma"]],
  },
  {
    de: "rafael", nome: "Eduardo Lima", tel: tel(115), cidade: "Carapicuíba", uf: "SP", carro: ["Volkswagen", "Fox", 2013],
    etapa: "perdido", perda: "preco", temp: "frio", criado: -18, resumo: "Achou caro e preferiu ficar sem proteção.",
    conversa: [[-10, "17:00", "c", "Ficou caro pra mim, vou deixar pra depois"]],
  },
  {
    de: "rafael", nome: "Renata Duarte", tel: tel(116), cidade: "São Bernardo do Campo", uf: "SP", carro: ["Hyundai", "Creta", 2021],
    etapa: "conversando", temp: "morno", criado: -2,
    resumo: "Pediu informações gerais da proteção do Creta 2021.",
    conversa: [[0, "08:30", "c", "Bom dia! Como funciona a proteção de vocês pro Creta?"]],
  },

  // Bianca.
  {
    de: "bianca", nome: "André Carvalho", tel: tel(201), cidade: "Ribeirão Preto", uf: "SP", carro: ["Toyota", "Hilux", 2019],
    etapa: "negociando", temp: "quente", criado: -11, passo: "Enviar contrato da Hilux", quando: 0,
    resumo: "Quer proteger a Hilux 2019 usada no sítio. Aceitou o valor.", interesses: ["Cobertura rural"],
    conversa: [[-1, "07:30", "c", "Pode preparar o contrato da Hilux que eu assino hoje"]],
  },
  {
    de: "bianca", nome: "Camila Ramos", tel: tel(202), cidade: "Franca", uf: "SP", carro: ["Fiat", "Mobi", 2020],
    etapa: "cotacao_enviada", temp: "quente", criado: -7, resumo: "Recebeu a cotação do Mobi e sumiu.",
    conversa: [[-4, "13:00", "v", "Camila, segue a cotação do Mobi: R$ 129,90."]],
  },
  {
    de: "bianca", nome: "Rodrigo Freitas", tel: tel(203), cidade: "Araraquara", uf: "SP", carro: ["Chevrolet", "Tracker", 2022],
    etapa: "conversando", temp: "morno", criado: -3, passo: "Ligar para entender o uso do carro", quando: 1,
    conversa: [[-1, "18:00", "c", "Oi, me liga amanhã pra falar da Tracker"]],
  },
  { de: "bianca", nome: "Beatriz Melo", tel: tel(204), etapa: "novo", temp: "morno", criado: -2 },
  {
    de: "bianca", nome: "Felipe Azevedo", tel: tel(205), cidade: "São Carlos", uf: "SP", carro: ["Honda", "Civic", 2017],
    etapa: "fechado", temp: "quente", criado: -15, resumo: "Fechou a proteção do Civic 2017.",
    conversa: [[-3, "10:00", "c", "Fechado então! Pode mandar o boleto"]],
  },
  {
    de: "bianca", nome: "Larissa Cardoso", tel: tel(206), cidade: "Bauru", uf: "SP", carro: ["Renault", "Sandero", 2016],
    etapa: "perdido", perda: "ja_tem_protecao", temp: "frio", criado: -16, resumo: "Renovou com a associação que já tinha.",
    conversa: [[-9, "16:00", "c", "Acabei renovando com a minha associação, obrigada"]],
  },
  {
    de: "bianca", nome: "Marcelo Dias", tel: tel(207), cidade: "Piracicaba", uf: "SP", carro: ["Volkswagen", "Polo", 2021],
    etapa: "cotacao_enviada", temp: "morno", criado: -6, passo: "Retomar a cotação do Polo", quando: -3,
    conversa: [[-5, "11:00", "c", "Vou ver e te falo semana que vem"]],
  },
  {
    de: "bianca", nome: "Priscila Martins", tel: tel(208), cidade: "Limeira", uf: "SP", carro: ["Peugeot", "208", 2020],
    etapa: "conversando", temp: "frio", criado: -8, conversa: [[-6, "09:00", "c", "Agora não é um bom momento"]],
  },
  {
    de: "bianca", nome: "Leonardo Castro", tel: tel(209), cidade: "Americana", uf: "SP", carro: ["Fiat", "Toro", 2021],
    etapa: "negociando", temp: "quente", criado: -9, passo: "Mandar condição para pagamento anual", quando: 2,
    conversa: [[-1, "14:00", "c", "Se der desconto no anual eu fecho essa semana"]],
  },
  {
    de: "bianca", nome: "Tatiane Souza", tel: tel(210), cidade: "Indaiatuba", uf: "SP", carro: ["Citroën", "C3", 2019],
    etapa: "conversando", temp: "morno", criado: -1, conversa: [[0, "10:00", "c", "Oi, vocês protegem C3 2019?"]],
  },
  {
    de: "bianca", nome: "Vinícius Araújo", tel: tel(211), cidade: "Hortolândia", uf: "SP", carro: ["Hyundai", "HB20S", 2018],
    etapa: "fechado", temp: "quente", criado: -25, conversa: [[-12, "10:00", "c", "Pode fechar"]],
  },
  { de: "bianca", nome: "Daniela Pinto", tel: tel(212), etapa: "novo", temp: "morno", criado: 0 },
  {
    de: "bianca", nome: "Henrique Batista", tel: tel(213), cidade: "Sumaré", uf: "SP", carro: ["Ford", "EcoSport", 2015],
    etapa: "perdido", perda: "sem_resposta", temp: "frio", criado: -22, conversa: [[-20, "10:00", "v", "Henrique, conseguiu ver a cotação?"]],
  },

  // Diego.
  {
    de: "diego", nome: "Mariana Fernandes", tel: tel(301), cidade: "Santos", uf: "SP", carro: ["Jeep", "Compass", 2022],
    etapa: "cotacao_enviada", temp: "quente", criado: -6, resumo: "Gostou da cotação do Compass e parou de responder.",
    conversa: [[-4, "12:00", "c", "Gostei bastante, vou ver as datas"]],
  },
  {
    de: "diego", nome: "Ricardo Monteiro", tel: tel(302), cidade: "São Vicente", uf: "SP", carro: ["Chevrolet", "S10", 2018],
    etapa: "negociando", temp: "quente", criado: -10, passo: "Fechar a adesão da S10", quando: 0,
    conversa: [[-1, "17:00", "c", "Amanhã eu passo os documentos da S10"]],
  },
  {
    de: "diego", nome: "Cristina Vieira", tel: tel(303), cidade: "Praia Grande", uf: "SP", carro: ["Fiat", "Strada", 2023],
    etapa: "conversando", temp: "morno", criado: -5, conversa: [[-4, "15:00", "c", "Me manda mais detalhes da cobertura"]],
  },
  { de: "diego", nome: "Fábio Correia", tel: tel(304), etapa: "novo", temp: "morno", criado: -3 },
  {
    de: "diego", nome: "Luciana Rezende", tel: tel(305), cidade: "Guarujá", uf: "SP", carro: ["Renault", "Duster", 2019],
    etapa: "fechado", temp: "quente", criado: -14, conversa: [[-5, "10:00", "c", "Fechado, pode seguir"]],
  },
  {
    de: "diego", nome: "Otávio Mendes", tel: tel(306), cidade: "Cubatão", uf: "SP", carro: ["Volkswagen", "T-Cross", 2021],
    etapa: "perdido", perda: "desistiu", temp: "frio", criado: -13, conversa: [[-8, "10:00", "c", "Desisti, vou vender o carro"]],
  },
  {
    de: "diego", nome: "Simone Farias", tel: tel(307), cidade: "Bertioga", uf: "SP", carro: ["Toyota", "Yaris", 2020],
    etapa: "cotacao_enviada", temp: "morno", criado: -4, passo: "Ligar para tirar dúvidas da cotação", quando: 1,
    conversa: [[-1, "19:00", "c", "Amanhã me liga pra tirar umas dúvidas"]],
  },
  {
    de: "diego", nome: "Wagner Lopes", tel: tel(308), cidade: "Mongaguá", uf: "SP", carro: ["Honda", "HR-V", 2019],
    etapa: "conversando", temp: "frio", criado: -7, conversa: [[-6, "11:00", "c", "Vou pensar"]],
  },
  {
    de: "diego", nome: "Elaine Batista", tel: tel(309), cidade: "Itanhaém", uf: "SP", carro: ["Nissan", "Versa", 2021],
    etapa: "negociando", temp: "morno", criado: -9, passo: "Rever a mensalidade do Versa", quando: -1,
    conversa: [[-3, "10:00", "c", "Se baixar um pouco a mensalidade eu fecho"]],
  },
  {
    de: "diego", nome: "Murilo Campos", tel: tel(310), cidade: "Peruíbe", uf: "SP", carro: ["Fiat", "Cronos", 2022],
    etapa: "conversando", temp: "quente", criado: -1, conversa: [[0, "09:00", "c", "Bom dia! Quero proteger meu Cronos hoje ainda"]],
  },
  {
    de: "diego", nome: "Kátia Ramos", tel: tel(311), cidade: "Santos", uf: "SP", carro: ["Chevrolet", "Spin", 2017],
    etapa: "fechado", temp: "quente", criado: -30, conversa: [[-18, "10:00", "c", "Pode fechar, obrigada"]],
  },
];

function textoDaConversa(falas: Fala[], cliente: string, consultor: string) {
  return falas
    .map(([n, hora, quem, texto]) => `${ddmmaaaa(n)} ${hora} - ${quem === "c" ? cliente : consultor}: ${texto}`)
    .join("\n");
}

async function ou<T>(promessa: PromiseLike<{ data: T; error: unknown }>, oque: string): Promise<NonNullable<T>> {
  const { data, error } = await promessa;
  if (error) throw new Error(`${oque}: ${JSON.stringify(error)}`);
  return data as NonNullable<T>;
}

/** Os acessos de exemplo: os dois do .env.local e os outros consultores, com senha aleatória. */
function acessosDeExemplo(): Record<Pessoa, { email: string; senha: string | null }> {
  const fixos: Partial<Record<Pessoa, { email: string; senha: string }>> = {
    helena: { email: process.env.SEED_GESTOR_EMAIL ?? "helena.gestora@prosa.test", senha: process.env.SEED_GESTOR_SENHA ?? "" },
    rafael: { email: process.env.SEED_CONSULTOR_EMAIL ?? "rafael.consultor@prosa.test", senha: process.env.SEED_CONSULTOR_SENHA ?? "" },
  };
  return Object.fromEntries(
    (Object.keys(PESSOAS) as Pessoa[]).map((chave) => [chave, fixos[chave] ?? { email: `${chave}.consultor@prosa.test`, senha: null }]),
  ) as Record<Pessoa, { email: string; senha: string | null }>;
}

/**
 * Apaga os dados de exemplo e as contas de teste (e2e e testes de banco), mas
 * mantém as quatro contas de demonstração com o mesmo id: quem está logado não
 * perde a sessão quando os dados são semeados de novo.
 */
async function limpar() {
  const { data } = await banco.auth.admin.listUsers({ perPage: 500 });
  const doProsa = (data?.users ?? []).filter((u) => u.email?.endsWith("@prosa.test"));
  const demonstracao = new Set(Object.values(acessosDeExemplo()).map((a) => a.email.toLowerCase()));
  if (doProsa.length) await ou(banco.from("clientes").delete().in("consultor_id", doProsa.map((u) => u.id)), "apagar clientes");
  // A triagem do WhatsApp (RN-37) também recomeça do zero.
  await ou(banco.from("contatos_whatsapp").delete().neq("wa_id", ""), "apagar triagem do WhatsApp");
  const ficam = doProsa.filter((u) => demonstracao.has(u.email!.toLowerCase()));
  if (ficam.length) {
    await ou(banco.from("metas").delete().in("perfil_id", ficam.map((u) => u.id)), "apagar metas");
    // Cota de IA cheia para quem for avaliar.
    await ou(banco.from("uso_ia").delete().in("perfil_id", ficam.map((u) => u.id)), "zerar a cota de IA");
  }
  const sobram = doProsa.filter((u) => !demonstracao.has(u.email!.toLowerCase()));
  for (const u of sobram) await banco.auth.admin.deleteUser(u.id);
  return sobram.length;
}

async function criarPessoas() {
  const ids = {} as Record<Pessoa, string>;
  const acessos = acessosDeExemplo();
  const { data: lista } = await banco.auth.admin.listUsers({ perPage: 500 });
  for (const [chave, pessoa] of Object.entries(PESSOAS) as [Pessoa, (typeof PESSOAS)[Pessoa]][]) {
    const acesso = acessos[chave];
    if (!acesso.email.endsWith("@prosa.test")) throw new Error("Os e-mails de exemplo precisam terminar em @prosa.test.");
    const existente = (lista?.users ?? []).find((u) => u.email?.toLowerCase() === acesso.email.toLowerCase());
    if (existente) {
      // Mesma conta, mesmo id: a sessão aberta continua valendo. A senha do .env.local continua a mesma.
      if (acesso.senha) {
        if (acesso.senha.length < 10) throw new Error(`Defina uma senha de teste para ${chave} no .env.local.`);
        await banco.auth.admin.updateUserById(existente.id, { password: acesso.senha });
      }
      ids[chave] = existente.id;
    } else {
      const senha = acesso.senha ?? randomBytes(18).toString("base64url");
      if (senha.length < 10) throw new Error(`Defina uma senha de teste para ${chave} no .env.local.`);
      const { data, error } = await banco.auth.admin.createUser({ email: acesso.email, password: senha, email_confirm: true });
      if (error || !data.user) throw new Error(`criar ${chave}: ${error?.message}`);
      ids[chave] = data.user.id;
    }
    await ou(
      banco.from("perfis").upsert({ id: ids[chave], nome: pessoa.nome, papel: pessoa.papel, whatsapp: pessoa.whatsapp, genero: pessoa.genero, ativo: true }),
      `perfil ${chave}`,
    );
  }
  return ids;
}

/** RN-41: o que enriquece a ficha. Tudo fictício: placas da série BRA e e-mails em example.com, que não existe. */
const MARCADORES = [["Indicação", "verde"], ["Motorista de app", "azul"], ["Frota", "roxo"], ["Renovação", "amarelo"], ["Cuidado extra", "vermelho"]] as const;
const ORIGENS_DE_EXEMPLO = ["whatsapp", "indicacao", "instagram", "whatsapp", "google", "facebook", "indicacao", "evento"] as const;
const CORES_DE_CARRO = ["Prata", "Branco", "Preto", "Cinza", "Vermelho"] as const;
const USOS_DE_EXEMPLO = ["particular", "particular", "aplicativo", "trabalho"] as const;
const HORAS = ["09:30", "11:00", "14:30", "16:00"] as const;
const emailDe = (nome: string) => `${nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().split(/\s+/).join(".")}@example.com`;
const placaDe = (n: number) => `BRA${n % 10}${"ABCDEFGHIJ"[Math.floor(n / 10) % 10]}${String((n * 37) % 100).padStart(2, "0")}`;

/** Cria os que faltam e devolve o id de cada um. Marcador criado pelo gestor fica como está. */
async function criarMarcadores(): Promise<string[]> {
  const existentes = await ou(banco.from("marcadores").select("id, nome"), "marcadores");
  const faltam = MARCADORES.filter(([nome]) => !existentes.some((m) => m.nome.toLowerCase() === nome.toLowerCase()));
  const novos = faltam.length ? await ou(banco.from("marcadores").insert(faltam.map(([nome, cor]) => ({ nome, cor }))).select("id, nome"), "criar marcadores") : [];
  return MARCADORES.map(([nome]) => [...existentes, ...novos].find((m) => m.nome.toLowerCase() === nome.toLowerCase())!.id);
}

/** Uns com a ficha cheia, outros com o que falta à vista: é assim numa carteira de verdade. */
function extrasDaFicha(e: Pick<Exemplo, "nome" | "carro" | "quando">, n: number) {
  return {
    email: n % 3 === 2 ? null : emailDe(e.nome),
    origem: ORIGENS_DE_EXEMPLO[n % ORIGENS_DE_EXEMPLO.length]!,
    veiculo_placa: e.carro && n % 4 !== 3 ? placaDe(n) : null,
    veiculo_cor: e.carro && n % 4 !== 3 ? CORES_DE_CARRO[n % CORES_DE_CARRO.length]! : null,
    veiculo_uso: e.carro ? USOS_DE_EXEMPLO[n % USOS_DE_EXEMPLO.length]! : null,
    proximo_contato_hora: e.quando === undefined || n % 3 === 2 ? null : HORAS[n % HORAS.length]!,
  };
}

async function marcar(clienteId: string, n: number, marcadores: string[]) {
  const escolhidos = [n % 8 === 1 && 0, n % 4 === 2 && 1, n % 9 === 0 && 2, n % 7 === 3 && 3, n % 11 === 5 && 4].filter((i): i is number => typeof i === "number");
  if (escolhidos.length) await ou(banco.from("clientes_marcadores").insert(escolhidos.map((i) => ({ cliente_id: clienteId, marcador_id: marcadores[i]! }))), "marcar cliente");
  if (n % 9 === 0) await ou(banco.from("veiculos").insert({ cliente_id: clienteId, marca: "Fiat", modelo: "Fiorino", ano: 2020, placa: placaDe(n + 60) }), "outro veículo");
}

async function criarCliente(e: Exemplo, n: number, ids: Record<Pessoa, string>, marcadores: string[]) {
  const consultor = PESSOAS[e.de].nome.split(" ")[0]!;
  const cliente = await ou(
    banco
      .from("clientes")
      .insert({
        consultor_id: ids[e.de],
        nome: e.nome,
        telefone: e.tel ?? null,
        cidade: e.cidade ?? null,
        uf: e.uf ?? null,
        veiculo_marca: e.carro?.[0] ?? null,
        veiculo_modelo: e.carro?.[1] ?? null,
        veiculo_ano: e.carro?.[2] ?? null,
        etapa: e.etapa,
        motivo_perda: e.perda ?? null,
        temperatura: e.temp,
        resumo: e.resumo ?? null,
        objecoes: e.objecoes ?? [],
        interesses: e.interesses ?? [],
        proximo_passo: e.passo ?? null,
        proximo_contato_em: e.quando === undefined ? null : dia(e.quando),
        mensagem_sugerida: e.sugerida ?? null,
        ...extrasDaFicha(e, n),
        criado_em: instante(e.criado, "08:00"),
      })
      .select("id")
      .single(),
    `cliente ${e.nome}`,
  );
  await marcar(cliente.id, n, marcadores);

  // Quem já entra fechado ou perdido ganha o evento da mudança de etapa, no dia da última conversa,
  // como se o consultor tivesse mudado pela ficha. É o que o painel do time conta (RN-23).
  if (e.etapa === "fechado" || e.etapa === "perdido") {
    const fim = e.conversa?.at(-1);
    await ou(
      banco.from("eventos").insert({
        cliente_id: cliente.id,
        autor_id: ids[e.de],
        tipo: "etapa",
        detalhe: { de: "negociando", para: e.etapa, motivo_perda: e.perda ?? null },
        em: fim ? instante(fim[0], fim[1]) : instante(e.criado, "18:00"),
      }),
      `evento de ${e.nome}`,
    );
  }

  if (!e.conversa?.length) return;
  const texto = textoDaConversa(e.conversa, e.nome, consultor);
  const ultima = e.conversa.at(-1)!;
  const conversa = await ou(
    banco
      .from("conversas")
      .insert({ cliente_id: cliente.id, autor_id: ids[e.de], origem: "colada", texto, situacao: "lida", criada_em: instante(ultima[0], ultima[1]) })
      .select("id")
      .single(),
    "conversa",
  );
  const mensagens = imprimir(cliente.id, separarMensagens(texto).mensagens).map((m) => ({
    conversa_id: conversa.id,
    cliente_id: cliente.id,
    enviada_em: m.enviadaEm,
    autor_nome: m.autor,
    lado: (m.autor === consultor ? "consultor" : "cliente") as "consultor" | "cliente",
    texto: m.texto,
    tipo: m.tipo,
    impressao: m.impressao,
  }));
  await ou(banco.from("mensagens").insert(mensagens), "mensagens");

  const leitura = await ou(
    banco
      .from("leituras")
      .insert({
        conversa_id: conversa.id,
        cliente_id: cliente.id,
        modelo: "exemplo",
        resumo: e.resumo ?? null,
        mensagem_sugerida: e.sugerida ?? null,
        criada_em: instante(ultima[0], ultima[1]),
      })
      .select("id")
      .single(),
    "leitura",
  );
  const trecho = ultima[3].split("\n")[0]!;
  // O valor anterior é o que a ficha teria antes da leitura: assim o Desfazer da demonstração funciona.
  const aplicadas = [
    e.resumo && { campo: "resumo", valor_anterior: null, valor_novo: e.resumo },
    e.temp !== "morno" && { campo: "temperatura", valor_anterior: "morno", valor_novo: e.temp },
    e.passo && { campo: "proximo_passo", valor_anterior: null, valor_novo: e.passo },
  ].filter(Boolean) as { campo: string; valor_anterior: string | null; valor_novo: string }[];
  const linhas = aplicadas.map((a) => ({ leitura_id: leitura.id, cliente_id: cliente.id, ...a, trecho, situacao: "aplicada", motivo: "" }));
  if (e.pendente) {
    linhas.push({
      leitura_id: leitura.id,
      cliente_id: cliente.id,
      campo: e.pendente.campo,
      valor_anterior: e.pendente.campo === "etapa" ? e.etapa : null,
      valor_novo: e.pendente.valor as string,
      trecho: e.pendente.trecho,
      situacao: "pendente",
      motivo: e.pendente.motivo,
    } as (typeof linhas)[number]);
  }
  await ou(banco.from("mudancas").insert(linhas), "mudanças");
}

/**
 * RN-30: 90 dias de história para os painéis fazerem sentido. Clientes já
 * decididos (fechados ou perdidos), com a proposta, a decisão e a primeira
 * resposta nas datas certas. Sorteio com semente fixa: sempre a mesma história.
 */
const PRIMEIROS = ["Ana", "Bruno", "Carla", "Davi", "Elisa", "Felipe", "Gabriela", "Hugo", "Isabela", "João", "Karina", "Leandro", "Marina", "Nícolas", "Olívia", "Paulo", "Renata", "Sérgio", "Tatiane", "Vinícius"];
const SOBRENOMES = ["Albuquerque", "Barros", "Campos", "Duarte", "Esteves", "Freitas", "Guimarães", "Lacerda", "Macedo", "Nogueira", "Pacheco", "Queiroz", "Rezende", "Sampaio", "Toledo", "Vasconcelos"];
const CARROS: [string, string, number][] = [
  ["Chevrolet", "Onix", 2019], ["Volkswagen", "Gol", 2016], ["Fiat", "Argo", 2021], ["Hyundai", "HB20", 2020], ["Toyota", "Corolla", 2018],
  ["Renault", "Kwid", 2022], ["Jeep", "Renegade", 2019], ["Honda", "Fit", 2015], ["Fiat", "Strada", 2023], ["Volkswagen", "Polo", 2020],
];
const OBJECOES = ["acha a adesão cara", "quer carro reserva", "compara com seguro", "mensalidade alta", "quer ver com a família"];
const PERDAS = ["preco", "preco", "ja_tem_protecao", "sem_resposta", "desistiu", "fora_do_perfil"] as const;
/** Quanto cada consultor converte e quanto demora para responder, para o painel ter diferença real. */
const PERFIL_DE_VENDA: Record<Exclude<Pessoa, "helena">, { clientes: number; conversao: number; respostaMin: [number, number] }> = {
  rafael: { clientes: 20, conversao: 0.45, respostaMin: [8, 90] },
  bianca: { clientes: 22, conversao: 0.6, respostaMin: [3, 25] },
  diego: { clientes: 18, conversao: 0.35, respostaMin: [30, 240] },
};

function sorteio(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

async function criarHistoria(ids: Record<Pessoa, string>) {
  const r = sorteio(2812);
  const escolher = <T,>(lista: readonly T[]) => lista[Math.floor(r() * lista.length)]!;
  const hora = (min: number) => `${String(8 + Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  type Planejado = { de: Exclude<Pessoa, "helena">; nome: string; criado: number; proposta: number; decisao: number; fechou: boolean; perda: string | null; carro: [string, string, number]; objecoes: string[]; resposta: number };
  const planejados: Planejado[] = [];
  let n = 0;
  for (const [de, perfil] of Object.entries(PERFIL_DE_VENDA) as [Exclude<Pessoa, "helena">, (typeof PERFIL_DE_VENDA)["rafael"]][]) {
    for (let i = 0; i < perfil.clientes; i++) {
      const criado = -88 + Math.floor(r() * 80); // de 88 a 9 dias atrás
      const proposta = Math.min(-1, criado + 1 + Math.floor(r() * 3));
      const decisao = Math.min(-1, proposta + 2 + Math.floor(r() * 9));
      const fechou = r() < perfil.conversao;
      planejados.push({
        de,
        nome: `${PRIMEIROS[n % PRIMEIROS.length]} ${SOBRENOMES[(n * 7 + 3) % SOBRENOMES.length]}`,
        criado,
        proposta,
        decisao,
        fechou,
        perda: fechou ? null : escolher(PERDAS),
        carro: escolher(CARROS),
        objecoes: r() < 0.6 ? [escolher(OBJECOES)] : [],
        resposta: perfil.respostaMin[0] + Math.floor(r() * (perfil.respostaMin[1] - perfil.respostaMin[0])),
      });
      n++;
    }
  }

  const clientes = await ou(
    banco
      .from("clientes")
      .insert(
        planejados.map((p, i) => ({
          consultor_id: ids[p.de],
          nome: p.nome,
          veiculo_marca: p.carro[0],
          veiculo_modelo: p.carro[1],
          veiculo_ano: p.carro[2],
          etapa: p.fechou ? "fechado" : "perdido",
          motivo_perda: p.perda,
          temperatura: p.fechou ? "quente" : "frio",
          objecoes: p.objecoes,
          ...extrasDaFicha(p, i),
          resumo: p.fechou ? `Fechou a proteção do ${p.carro[1]} ${p.carro[2]}.` : "Não fechou.",
          criado_em: instante(p.criado, "08:00"),
          ultima_conversa_em: instante(p.decisao, "16:00"),
        })),
      )
      .select("id, nome"),
    "clientes da história",
  );
  const idDe = new Map(clientes.map((c) => [c.nome, c.id]));

  await ou(
    banco.from("eventos").insert(
      planejados.flatMap((p) => [
        { cliente_id: idDe.get(p.nome)!, autor_id: ids[p.de], tipo: "etapa", detalhe: { de: "conversando", para: "cotacao_enviada", motivo_perda: null }, em: instante(p.proposta, "11:00") },
        { cliente_id: idDe.get(p.nome)!, autor_id: ids[p.de], tipo: "etapa", detalhe: { de: "cotacao_enviada", para: p.fechou ? "fechado" : "perdido", motivo_perda: p.perda }, em: instante(p.decisao, "16:00") },
      ]),
    ),
    "eventos da história",
  );

  // A primeira mensagem do cliente e a primeira resposta, para o tempo de resposta.
  const conversas = await ou(
    banco
      .from("conversas")
      .insert(planejados.map((p) => ({ cliente_id: idDe.get(p.nome)!, autor_id: ids[p.de], origem: "colada", texto: "Conversa de exemplo.", situacao: "lida", criada_em: instante(p.criado, "09:00") })))
      .select("id, cliente_id"),
    "conversas da história",
  );
  const conversaDe = new Map(conversas.map((c) => [c.cliente_id, c.id]));
  await ou(
    banco.from("mensagens").insert(
      planejados.flatMap((p) => {
        const id = idDe.get(p.nome)!;
        const consultor = PESSOAS[p.de].nome.split(" ")[0]!;
        const falas = [
          { enviadaEm: instante(p.criado, "08:00"), autor: p.nome, texto: `Oi, quanto fica a proteção pro meu ${p.carro[1]} ${p.carro[2]}?`, tipo: "texto" as const },
          { enviadaEm: instante(p.criado, hora(p.resposta)), autor: consultor, texto: `Oi, ${p.nome.split(" ")[0]}! Já te mando a cotação.`, tipo: "texto" as const },
        ];
        return imprimir(id, falas).map((m, i) => ({
          conversa_id: conversaDe.get(id)!,
          cliente_id: id,
          enviada_em: m.enviadaEm,
          autor_nome: m.autor,
          lado: (i === 0 ? "cliente" : "consultor") as "cliente" | "consultor",
          texto: m.texto,
          tipo: m.tipo,
          impressao: m.impressao,
        }));
      }),
    ),
    "mensagens da história",
  );

  // Metas de vendas do mês: do time e de cada consultor.
  const mes = `${HOJE.slice(0, 7)}-01`;
  await ou(
    banco.from("metas").insert([
      { perfil_id: null, mes, tipo: "vendas", alvo: 15 },
      { perfil_id: ids.rafael, mes, tipo: "vendas", alvo: 5 },
      { perfil_id: ids.bianca, mes, tipo: "vendas", alvo: 6 },
      { perfil_id: ids.diego, mes, tipo: "vendas", alvo: 4 },
    ]),
    "metas",
  );
  return planejados.length;
}

/**
 * RN-25 a RN-28: um lead de exemplo que chegou pelo WhatsApp oficial, para quem
 * avalia ver o assistente sem precisar mandar mensagem. Número e conversa
 * fictícios; a janela de 24 horas já fechou, então nada é enviado.
 */
async function criarLeadDoWhatsapp(ids: Record<Pessoa, string>) {
  const quando = (min: number) => new Date(new Date(instante(-2, "19:00")).getTime() + min * 60000).toISOString();
  const cliente = await ou(
    banco
      .from("clientes")
      .insert({
        consultor_id: ids.diego,
        nome: "Marcos Vieira",
        telefone: "+5511900000777",
        whatsapp_id: "5511900000777",
        whatsapp_janela_ate: quando(-60 + 24 * 60),
        cidade: "Campinas",
        uf: "SP",
        veiculo_marca: "Chevrolet",
        veiculo_modelo: "Onix",
        veiculo_ano: 2019,
        etapa: "conversando",
        temperatura: "quente",
        resumo: "Chegou pelo WhatsApp do Prosa querendo cotar um Chevrolet Onix 2019 e mora em Campinas/SP. O assistente anotou os dados e passou para o especialista cotar.",
        proximo_passo: "Mandar a cotação do Onix 2019",
        proximo_contato_em: dia(0),
        atendimento: "consultor",
        atendimento_motivo: "Pronto para cotar.",
        fipe_chave: "chevrolet|onix|2019",
        fipe_minimo: 52300,
        fipe_maximo: 61900,
        fipe_versoes: 4,
        fipe_descricao: "ONIX HATCH LT 1.0 8V FlexPower 5p Mec.",
        fipe_referencia: "dezembro de 2026",
        fipe_consultado_em: quando(1),
        criado_em: quando(0),
      })
      .select("id")
      .single(),
    "lead do WhatsApp",
  );
  const falas: { min: number; lado: "cliente" | "consultor"; texto: string; automatica: boolean }[] = [
    { min: 0, lado: "cliente", texto: "Boa noite! Quanto fica a proteção pra um Onix?", automatica: false },
    {
      min: 1,
      lado: "consultor",
      texto: comApresentacao("Para adiantar a sua cotação, me conta:\n• o ano do Onix\n• a cidade onde você mora", true, "Marcos", new Date(quando(1))),
      automatica: true,
    },
    { min: 3, lado: "cliente", texto: "2019, moro em Campinas", automatica: false },
    {
      min: 4,
      lado: "consultor",
      texto: textoDePassagemComFipe(
        { nome: "Marcos Vieira", veiculoMarca: "Chevrolet", veiculoModelo: "Onix", veiculoAno: 2019, cidade: "Campinas", uf: "SP" },
        { minimo: 52300, maximo: 61900, referencia: "dezembro de 2026", tipo: "carro" },
        "Marcos",
        new Date(quando(4)),
      ),
      automatica: true,
    },
  ];
  for (const [i, f] of falas.entries()) {
    const conversa = await ou(
      banco
        .from("conversas")
        .insert({ cliente_id: cliente.id, autor_id: ids.diego, origem: f.lado === "cliente" ? "whatsapp" : "resposta_whatsapp", texto: f.texto, situacao: f.lado === "cliente" ? "lida" : "sem_novidade", criada_em: quando(f.min) })
        .select("id")
        .single(),
      "conversa do WhatsApp",
    );
    await ou(
      banco.from("mensagens").insert({
        conversa_id: conversa.id,
        cliente_id: cliente.id,
        enviada_em: quando(f.min),
        autor_nome: f.lado === "cliente" ? "Marcos Vieira" : "Assistente",
        lado: f.lado,
        texto: f.texto,
        tipo: "texto",
        impressao: imprimir(cliente.id, [{ enviadaEm: quando(f.min), autor: `exemplo-${i}`, texto: f.texto, tipo: "texto" }])[0]!.impressao,
        wamid: `wamid.exemplo-${i}-${randomBytes(4).toString("hex")}`,
        envio: f.lado === "consultor" ? "lida" : null,
        automatica: f.automatica,
      }),
      "mensagem do WhatsApp",
    );
  }
  await ou(
    banco.from("eventos").insert({ cliente_id: cliente.id, autor_id: null, tipo: "atendimento", detalhe: { para: "consultor", motivo: "Pronto para cotar." }, em: quando(4) }),
    "passagem do assistente",
  );
}

async function principal() {
  const apagadas = await limpar();
  const ids = await criarPessoas();
  const marcadores = await criarMarcadores();
  for (const [n, exemplo] of EXEMPLOS.entries()) await criarCliente(exemplo, n, ids, marcadores);
  // A meta do time não é de ninguém: apaga a do mês antes de criar de novo.
  await ou(banco.from("metas").delete().is("perfil_id", null), "apagar metas do time");
  const historia = await criarHistoria(ids);
  await criarLeadDoWhatsapp(ids);
  console.log(`Prontos: ${Object.keys(ids).length} pessoas, ${EXEMPLOS.length} clientes de hoje e ${historia} da história de 90 dias, mais 1 lead de exemplo do WhatsApp (dia ${HOJE}). Contas de teste apagadas: ${apagadas}; as de demonstração continuam, com a sessão aberta.`);
}

principal().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
