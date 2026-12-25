---
tags: [tecnico, ia]
status: vivo
atualizado: 2026-12-25
---

# IA: contrato técnico

Situação: **planejado**. As regras de produto estão em [leitura da IA](../02-regras/leitura-da-ia.md). A escolha está na [decisão 0003](../05-decisoes/adr/0003-gemini-gratuito-com-revisao.md).

## Provedor

- **Gemini, nível gratuito**, pela chave do Google AI Studio, sem cartão cadastrado.
- **Modelo:** a definir na T07, olhando os limites que o AI Studio mostrar para a chave. A preferência é o Flash-Lite mais novo (cota diária maior), com o Flash como alternativa se a qualidade não bastar.
- **Limites conferidos no AI Studio:** _pendente; anotar aqui quando a chave existir._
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

## Áudio

O navegador grava com `MediaRecorder` (até 2 minutos) e envia para a ação do servidor, que manda o áudio para o Gemini em uma chamada só, pedindo a transcrição e a leitura. O áudio não é guardado (RN-22).

## Testes

- `src/ia` com o cliente do Gemini substituído por respostas gravadas: válida, inválida, com trecho falso, com etapa fechado.
- **Nenhum teste automático chama a API de verdade.** A chamada real é conferida à mão, poucas vezes, por causa da cota.
