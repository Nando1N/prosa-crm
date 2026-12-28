---
tags: [tecnico, ia]
status: vivo
atualizado: 2026-12-27
---

# IA: contrato técnico

Situação: **pronto e conferido com o Gemini de verdade** em 27/12 (resposta gravada em `src/ia/__respostas__/gravada-onix.json`, 2,2 s). As regras de produto estão em [leitura da IA](../02-regras/leitura-da-ia.md). A escolha está na [decisão 0003](../05-decisoes/adr/0003-gemini-gratuito-com-revisao.md).

## Provedor

- **Gemini, nível gratuito**, pela chave do Google AI Studio, sem cartão cadastrado.
- **Modelo:** `gemini-3.5-flash-lite`, com `gemini-3.1-flash-lite` de reserva quando o primeiro devolve 429, 404 ou 5xx. Os dois mudam pelo `.env` (`GEMINI_MODELO`, `GEMINI_MODELO_RESERVA`). Conferido em 27/12: chaves novas não têm os apelidos `-latest` (404), o `gemini-2.5-flash` não aceita usuários novos e o `gemini-3.5-flash` devolveu 503 (alta demanda).
- **Limites:** a primeira chave (26/12) respondia 402, porque o projeto dela tinha faturamento pré-pago. A chave atual é de um projeto **sem faturamento**, no nível gratuito. Se a cota acabar, o app salva a conversa como Não lida (RN-19) e diz o motivo na tela.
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

- **Resumo:** do cliente inteiro (ficha atual, mensagens já lidas e novas), sem citar etapa nem temperatura. Conferido no teste real de 28/12: antes, o resumo falava só da última mensagem.
- **Marca deduzida:** quando o cliente cita só o modelo e a marca é óbvia (HB20, Onix, Biz), a IA propõe a marca com confiança média e o modelo como trecho.
- **Campos permitidos:** `nome`, `telefone`, `cidade`, `uf`, `veiculo_marca`, `veiculo_modelo`, `veiculo_ano`, `etapa`, `motivo_perda`, `temperatura`, `objecoes`, `interesses`, `proximo_passo`, `proximo_contato_em`. Campo fora da lista é descartado.
- **`confianca` baixa** sempre vira pendente, mesmo em campo seguro.
- **`duvidas`** aparecem na tela da leitura, para o consultor perguntar ao cliente.
- **Nada inventado:** o prompt manda omitir o que a conversa não diz, e a RN-14 descarta o que vier sem prova.

## Falhas

| Falha | O que acontece |
|---|---|
| Sem chave, cota do Google, erro 429 ou 5xx | Conversa salva como **Não lida** (RN-19) |
| Mais de 20 s (45 s no áudio) | Cancela e salva como **Não lida**; no áudio, nada é salvo e a cota volta |
| JSON inválido ou fora do esquema | Uma nova tentativa; se falhar, **Não lida**, com a resposta crua guardada em `leituras.erro` |
| Trecho que não existe na conversa | Só aquela mudança é descartada |

## Código

| Arquivo | O que faz |
|---|---|
| `src/ia/pedido.ts` | Instruções fixas, esquema JSON, `montarPedido`, `textoDaConversa` e `conferirResposta` (Zod). Puro. |
| `src/ia/ler.ts` | `lerComIa` e `transcreverComIa`: tempo máximo, troca de modelo, uma nova tentativa para resposta quebrada, mensagens de falha em português. Não conhece o Gemini. |
| `src/ia/gemini.ts` | A chamada real (`@google/genai`), só no servidor. |
| `src/banco/leitura.ts` | `guardarConversa`, `guardarAudio` e `lerConversa`: separar, impressão digital, salvar, cota, ler, `separarMudancas`, aplicar e registrar. Recebe o banco de quem pede e o leitor. |
| `src/app/(sistema)/clientes/leitura-acoes.ts` | Ações: trazer conversa (pela ficha e pelo menu), trazer áudio, Ler de novo, Confirmar, Recusar e Desfazer. |
| `scripts/gravar-resposta.ts` | Uma chamada real, à mão, que grava a resposta em `src/ia/__respostas__/gravada-*.json`. |

O trecho de prova é conferido contra o texto das mensagens novas (`textoDaConversa`), nunca contra as já lidas.

## Áudio

Duas chamadas, de propósito:

1. **Transcrever** (`transcreverComIa`, 45 s de limite): o áudio vai em `inlineData` com instruções só de transcrição e o esquema `{ transcricao }`.
2. **Ler**: a transcrição vira uma mensagem e segue `lerConversa`, igual à conversa colada. Assim a regra do trecho (RN-14) confere a leitura contra o que foi dito.

O navegador grava com `MediaRecorder` (ogg, webm ou mp4, o que ele souber; 32 kbps; para sozinho em 2 minutos), ou a pessoa escolhe o áudio do WhatsApp (`.opus`, `.ogg`, `.m4a`, `.mp3`, `.wav`). O arquivo vai na ação do servidor (até 4 MB; `serverActions.bodySizeLimit` em 4,5 MB, o teto da Vercel), passa só pela memória e não é guardado (RN-22). Conferido em 27/12 com o Gemini: `.wav` enviado e `webm` gravado no Chrome.

## Testes

- `src/ia/ler.test.ts` (21 testes): respostas **escritas à mão** seguindo este contrato, em `src/ia/__respostas__` (válida, embrulhada em bloco de código, quebrada, fora do esquema, com trecho falso, fechando venda), mais **uma gravada do Gemini de verdade** (`gravada-onix.json`), e a transcrição (formato, troca de modelo, nova tentativa, formato recusado).
- `src/banco/leitura.banco.test.ts` (10 testes, `npm run test:banco`): o caminho inteiro contra o Supabase com um consultor temporário: salvar, ler, aplicar, etapa pendente, não reler (RN-17), falha devolvendo a cota (RN-19), Ler de novo, IA desligada, limite do dia e o áudio (só o texto fica, duas leituras, falha sem salvar nada).
- `e2e/leitura-real.spec.ts` (`IA_REAL=1 npm run e2e -- leitura-real --project=claro`): **chama o Gemini de verdade** pelo navegador: conversa colada, áudio enviado, áudio gravado (o Chrome usa `e2e/arquivos/audio-cliente.wav`, voz sintética com dados fictícios, como microfone) e Trazer conversa pelo menu criando o cliente. Gasta 6 leituras da cota; fora do CI.
