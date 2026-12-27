/**
 * Faz UMA leitura de verdade no Gemini com uma conversa fictícia e grava a resposta crua (prefixo "gravada-")
 * em src/ia/__respostas__, para os testes usarem sem chamar a API.
 * Uso: npx tsx --env-file=.env.local scripts/gravar-resposta.ts <nome>
 */
import { writeFileSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";
import { ESQUEMA_JSON, INSTRUCOES, montarPedido, type MensagemDoPedido } from "../src/ia/pedido";

const novas: MensagemDoPedido[] = [
  { enviadaEm: "2026-12-26T14:02:00-03:00", autor: "Marcos", lado: "cliente", texto: "Boa tarde! Vi o anúncio, quanto fica a proteção pra um Onix 2019?" },
  { enviadaEm: "2026-12-26T14:05:00-03:00", autor: "Rafael", lado: "consultor", texto: "Boa tarde, Marcos! Fica R$ 189 por mês, com adesão de R$ 350. Inclui guincho 24h e carro reserva." },
  { enviadaEm: "2026-12-26T14:20:00-03:00", autor: "Marcos", lado: "cliente", texto: "Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso?" },
  { enviadaEm: "2026-12-26T14:22:00-03:00", autor: "Rafael", lado: "consultor", texto: "Tem sim, rastreador incluso. Consigo ver um desconto na adesão." },
  { enviadaEm: "2026-12-26T14:30:00-03:00", autor: "Marcos", lado: "cliente", texto: "Me chama sexta que eu vejo com minha esposa." },
];
const ficha = { nome: "Marcos", telefone: "+5511900000999", cidade: null, uf: null, veiculo_marca: null, veiculo_modelo: null, veiculo_ano: null, etapa: "novo" as const, motivo_perda: null, temperatura: null, objecoes: [], interesses: [], proximo_passo: null, proximo_contato_em: null, resumo: null };

async function principal() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const modelo = process.env.GEMINI_MODELO || "gemini-3.5-flash-lite";
  const inicio = Date.now();
  const r = await ai.models.generateContent({
    model: modelo,
    contents: montarPedido({ referencia: "2026-12-26", ficha, anteriores: [], novas }),
    config: { systemInstruction: INSTRUCOES, responseMimeType: "application/json", responseJsonSchema: ESQUEMA_JSON, temperature: 0.2 },
  });
  const nome = process.argv[2] ?? "onix";
  writeFileSync(`src/ia/__respostas__/gravada-${nome}.json`, r.text ?? "");
  console.log(modelo, `${Date.now() - inicio} ms`);
  console.log(r.text);
}

void principal();
