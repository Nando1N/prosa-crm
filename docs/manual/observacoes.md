# Observações da entrega (rascunho)

> Texto para o campo de observações da página de entrega. Revisar no dia 28: se a chave do Gemini estiver funcionando, apagar o parágrafo "Sobre a IA nesta demonstração".

**Prosa, o CRM que se preenche sozinho.** Feito para consultores de proteção veicular, que vendem pelo WhatsApp e não preenchem planilha. O consultor cola a conversa (ou importa o `.txt` do WhatsApp) e a IA atualiza a ficha: veículo, cidade, objeções, temperatura, próximo passo e a próxima mensagem. A tela Hoje diz quem chamar, por quê, e abre o WhatsApp com a mensagem escrita.

**O que mostra o produto em 1 minuto:** entre como consultor, abra a Fernanda Costa na tela Hoje ou em Clientes, veja a mudança "Fechado" esperando confirmação com o trecho da conversa, e clique em "Ver a leitura". Depois, em qualquer cliente, use "Usar uma conversa de exemplo" e "Salvar e ler". Como gestor, o Time mostra quem está usando o CRM e quais clientes quentes estão esfriando.

**Decisões que importam:**
- A IA sugere, o código decide: toda mudança precisa de um trecho literal da conversa como prova; etapa, telefone e motivo de perda esperam o consultor; a IA nunca fecha nem perde uma venda sozinha; tudo pode ser desfeito.
- O CRM funciona sem a IA: se ela falhar ou a cota acabar, a conversa fica salva como Não lida, com o botão Ler de novo.
- Permissões no banco (RLS): um consultor não vê o cliente do outro, e um acesso desativado cai na hora.
- Custo zero: Gemini no nível gratuito, WhatsApp sem API paga (colar, importar e link `wa.me`), Supabase e Vercel gratuitos.

**Sobre a IA nesta demonstração:** os clientes de exemplo já vêm com leituras prontas, marcadas como "Leitura de exemplo". Se a cota gratuita do Gemini acabar durante a avaliação, a conversa nova fica Não lida e a tela explica o motivo.

**Qualidade:** 99 testes das regras, 19 testes de permissão contra o banco real e 22 testes de tela (gestor e consultor, de 320 px a 1280 px, tema claro e escuro, acessibilidade com axe). CI no GitHub em todo PR. Toda a documentação (23 regras de negócio, decisões, diário) está em `docs/`, e todos os commits têm o Claude Code como coautor.

Todos os dados são fictícios.
