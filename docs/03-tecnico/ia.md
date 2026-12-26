---
tags: [tecnico, ia]
status: vivo
atualizado: 2026-12-26
---

# IA: contrato técnico

Situação: **pronto e testado com respostas escritas à mão; a chamada real ao Gemini ainda não respondeu** (veja Limites). As regras de produto estão em [leitura da IA](../02-regras/leitura-da-ia.md). A escolha está na [decisão 0003](../05-decisoes/adr/0003-gemini-gratuito-com-revisao.md).

## Provedor

- **Gemini, nível gratuito**, pela chave do Google AI Studio, sem cartão cadastrado.
- **Modelo:** `gemini-flash-latest`, com `gemini-flash-lite-latest` de reserva quando o primeiro devolve 429, 404 ou 5xx. Os dois mudam pelo `.env` (`GEMINI_MODELO`, `GEMINI_MODELO_RESERVA`). A lista de modelos foi conferida com a chave em 26/12.
- **Limites (26/12, madrugada):** a chave do `.env.local` lista os modelos, mas toda geração responde **402: "prepayment credits are depleted"**. O projeto do Google dessa chave está no faturamento pré-pago, sem crédito, e não no nível gratuito. Nenhum gasto foi feito. **Para a leitura real funcionar, é preciso uma chave criada num projeto do AI Studio sem faturamento** (nível gratuito). Até lá, o app salva as conversas como Não lida (RN-19) e diz o motivo na tela.
- **No gratuito, o Google pode usar o conteúdo para melhorar os produtos.** Só aceitável porque todos os dados são fictícios. Para uso real, nível pago.
- Antes de escrever o código, ler a documentação atual do SDK oficial (`@google/genai`). Não confiar na memória.

## Entrada

```text
Instruções fixas (sistema)
Data de referência: 2026-12-28 (data da última mensagem, São Paulo)
Ficha atual do cliente: { nome, telefone, veículo, etapa, temperatura, próximo passo... }
Mensagens novas, delimitadas:
<<<CONVERSA
[27/12 14:02] Cliente: ...
[27/12 14:05] Consultor: ...
CONVERSA>>>
```

Só as mensagens novas (RN-17), mais as últimas 10 já lidas como contexto.

## Saída (esquema estruturado)

A chamada usa saída em JSON com esquema. O mesmo esquema existe em Zod, que é quem decide.

```json
{
  "resumo": "Quer proteção para um Onix 2019, achou a adesão cara.",
  "mudancas": [
    {
      "campo": "temperatura",
      "valor": "morno",
      "trecho": "achei meio salgado essa adesão",
      "confianca": "alta"
    },
    {
      "campo": "proximo_contato_em",
      "valor": "2027-01-02",
      "trecho": "me chama sexta que eu vejo com minha esposa",
      "confianca": "media"
    }
  ],
  "mensagem_sugerida": "Oi, Marcos! Combinado de falar hoje...",
  "duvidas": ["Não ficou claro se o carro é financiado."]
}
```

- **Campos permitidos:** `nome`, `telefone`, `cidade`, `uf`, `veiculo_marca`, `veiculo_modelo`, `veiculo_ano`, `etapa`, `motivo_perda`, `temperatura`, `objecoes`, `interesses`, `proximo_passo`, `proximo_contato_em`. Campo fora da lista é descartado.
- **`confianca` baixa** sempre vira pendente, mesmo em campo seguro.
- **`duvidas`** aparecem na tela da leitura, para o consultor perguntar ao cliente.
- **Nada inventado:** o prompt manda omitir o que a conversa não diz, e a RN-14 descarta o que vier sem prova.

## Falhas

| Falha | O que acontece |
|---|---|
| Sem chave, cota do Google, erro 429 ou 5xx | Conversa salva como **Não lida** (RN-19) |
| Mais de 20 s | Cancela e salva como **Não lida** |
| JSON inválido ou fora do esquema | Uma nova tentativa; se falhar, **Não lida**, com a resposta crua guardada em `leituras.erro` |
| Trecho que não existe na conversa | Só aquela mudança é descartada |

## Código

| Arquivo | O que faz |
|---|---|
| `src/ia/pedido.ts` | Instruções fixas, esquema JSON, `montarPedido`, `textoDaConversa` e `conferirResposta` (Zod). Puro. |
| `src/ia/ler.ts` | `lerComIa`: 20 s de limite, troca de modelo, uma nova tentativa para resposta quebrada, mensagens de falha em português. Não conhece o Gemini. |
| `src/ia/gemini.ts` | A chamada real (`@google/genai`), só no servidor. |
| `src/banco/leitura.ts` | `guardarConversa` e `lerConversa`: separar, impressão digital, salvar, cota, ler, `separarMudancas`, aplicar e registrar. Recebe o banco de quem pede e o leitor. |
| `src/app/(sistema)/clientes/leitura-acoes.ts` | Ações: trazer conversa, Ler de novo, Confirmar, Recusar e Desfazer. |
| `scripts/gravar-resposta.ts` | Uma chamada real, à mão, que grava a resposta em `src/ia/__respostas__/gravada-*.json`. |

O trecho de prova é conferido contra o texto das mensagens novas (`textoDaConversa`), nunca contra as já lidas.

## Áudio

O navegador grava com `MediaRecorder` (até 2 minutos) e envia para a ação do servidor, que manda o áudio para o Gemini em uma chamada só, pedindo a transcrição e a leitura. O áudio não é guardado (RN-22).

## Testes

- `src/ia/ler.test.ts` (16 testes) usa respostas **escritas à mão** seguindo este contrato, em `src/ia/__respostas__`: válida, embrulhada em bloco de código, quebrada, fora do esquema, com trecho falso e fechando venda. Nenhuma delas veio do Gemini, porque a chave respondeu 402.
- `src/banco/leitura.banco.test.ts` (6 testes, `npm run test:banco`) faz o caminho inteiro contra o Supabase com um consultor temporário: salvar, ler, aplicar, deixar a etapa pendente, não reler (RN-17), falha devolvendo a cota (RN-19), Ler de novo, IA desligada e limite do dia.
- **Nenhum teste automático chama a API de verdade.** A chamada real é conferida à mão, poucas vezes, por causa da cota.
