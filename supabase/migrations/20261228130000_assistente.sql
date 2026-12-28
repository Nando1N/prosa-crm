-- Responder pelo Prosa e o assistente no WhatsApp (decisão 0012, RN-26 e RN-27).
-- Quem envia é sempre o servidor, depois de conferir quem pede: a Meta só aceita o token do servidor.

-- Quem atende o cliente no WhatsApp agora: o assistente (primeiro atendimento) ou o consultor.
alter table public.clientes add column atendimento text not null default 'assistente'
  check (atendimento in ('assistente', 'consultor'));
-- Por que o assistente parou (pediu uma pessoa, já dá para cotar, o consultor assumiu...).
alter table public.clientes add column atendimento_motivo text check (length(atendimento_motivo) <= 200);
grant update (atendimento, atendimento_motivo) on public.clientes to authenticated;

-- A mensagem enviada pelo Prosa vira uma conversa de origem própria, que não vai para a leitura.
alter table public.conversas drop constraint conversas_origem_check;
alter table public.conversas add constraint conversas_origem_check
  check (origem in ('colada', 'arquivo', 'audio', 'anotacao', 'contato_whatsapp', 'whatsapp', 'resposta_whatsapp'));

-- O caminho da mensagem que saiu: a Meta avisa enviada, entregue e lida pelo webhook.
alter table public.mensagens add column envio text check (envio in ('enviada', 'entregue', 'lida', 'falhou'));
alter table public.mensagens add column envio_erro text check (length(envio_erro) <= 300);
-- Escrita pelo assistente, e não por uma pessoa. Conta no teto de 5 por dia.
alter table public.mensagens add column automatica boolean not null default false;
create index mensagens_automaticas_idx on public.mensagens (cliente_id, enviada_em desc) where automatica;

-- O histórico mostra quando o assistente passou o cliente para o consultor, e quando voltou.
alter table public.eventos drop constraint eventos_tipo_check;
alter table public.eventos add constraint eventos_tipo_check
  check (tipo in ('criado', 'etapa', 'transferencia', 'reaberto', 'edicao', 'temperatura', 'atendimento'));
