# Observações da entrega

> Texto para o campo de observações da página de entrega. Os acessos de teste vão nos campos próprios da página, nunca aqui nem no repositório.

**Prosa, o CRM que se preenche sozinho.** Para consultores de proteção veicular, que vendem pelo WhatsApp e não preenchem planilha.

**Teste em 1 minuto, pelo seu celular:** mande "oi" para o WhatsApp do Prosa, **+55 11 96335-9114**, e depois o seu carro e a sua cidade (ex.: "tenho um HB20 2021, moro em Santos"). O assistente se apresenta, pergunta o que falta, consulta a tabela FIPE e passa para um especialista. Entre como gestor: o lead já está lá, com a ficha preenchida e a conversa na aba Conversa. Mande "SAIR" para parar as mensagens. Tente também "quero encomendar um bolo" ou "tenho um barco": recebe resposta educada e não vira lead. "Apagar meus dados" apaga tudo o que você mandou.

**A ideia.** O consultor perde vendas porque não registra nada: a conversa está no WhatsApp e o CRM fica vazio. No Prosa, o lead chega pelo WhatsApp oficial e a ficha se preenche sozinha. A conversa de um WhatsApp pessoal também entra (colar, `.txt`, `.zip` ou áudio), e a tela Hoje diz quem chamar, por quê, com a mensagem pronta.

**O que é diferente:**
- **Assistente no WhatsApp oficial** (Cloud API da Meta, número real): responde em segundos, em português cuidadoso, diz o horário de atendimento e nunca promete preço.
- **Triagem antes de virar lead:** pedido fora do assunto recebe uma resposta educada; spam, golpe e tentativa de manipular o assistente ficam sem resposta e não ocupam ninguém. O cliente que volta depois de passar para o especialista recebe um recado na mesma conversa.
- **FIPE de carros, motos e caminhões** e proposta pronta com a tabela de preços que o gestor edita.
- **A IA sugere, o código decide:** toda mudança na ficha vem com o trecho da conversa que a prova; etapa, telefone e motivo de perda esperam um toque; tudo pode ser desfeito. A IA nunca fecha nem perde uma venda sozinha.
- **Radar:** o consultor vê o que fazer hoje e por quê; o gestor vê aviso, prova em número e ação para o time.
- **Pergunte ao Prosa:** chat interno. O gestor pergunta "quem vendeu mais este mês?" ou "quantos quentes perdemos?"; o consultor conta "liguei pro Thiago, ele fecha na terça" e a ficha se atualiza, ou cadastra um cliente numa frase. Os números são do banco, nunca da IA, e a maioria das perguntas nem gasta IA. O consultor também manda o print da conversa e a ficha se preenche. Fica em toda tela ("Vamos bater uma prosa?"), guarda o histórico e o gestor audita o que cada um perguntou.
- **Ficha que se preenche no lugar**, com "O que falta saber": cada dado que falta vira um toque.
- **Painel do gestor** com período, comparação, metas e previsão; **funil que arrasta**, com Desfazer.

**Funciona de verdade:** sem tela de mentira. O app funciona sem a IA: se ela falhar, a conversa fica salva como Não lida, com Ler de novo. Se a cota gratuita da IA acabar durante a avaliação, toda tela avisa que não é falha do Prosa. Permissões no banco (RLS): o consultor só vê os próprios clientes, e um acesso desativado cai na hora. Os clientes de demonstração foram criados pelos próprios fluxos do app, com conversas fictícias lidas pela IA e a FIPE real; onde a FIPE não achou o modelo, a ficha fica sem valor em vez de inventar.

**Segurança e LGPD:** nenhuma chave no código, limite de tentativas de login, CSP e HSTS, avisos do WhatsApp guardados só em resumo por 7 dias, "SAIR" e "apagar meus dados" pelo próprio WhatsApp, e página de privacidade.

**Qualidade:** 412 testes das regras, 69 testes contra o banco real, testes de tela nos dois perfis de 320 px a 1280 px, temas claro e escuro, acessibilidade com axe, e testes de ponta a ponta com o Gemini de verdade. CI no GitHub em todo PR. As regras de negócio (RN-01 a RN-43), decisões e o diário estão em `docs/`. Todos os commits têm o Claude Code como coautor.

**O que ficou de fora:** templates aprovados pela Meta para escrever primeiro ao cliente depois de 24 horas (hoje o consultor usa o próprio WhatsApp pelo botão da tela Hoje); app instalável; foto enviada pelo WhatsApp; limite por minuto no chat; integração com sistemas de vistoria e de cobrança.

**Custo zero:** Gemini, Supabase, Vercel e a Cloud API da Meta no nível gratuito. Todos os dados de exemplo são fictícios.
