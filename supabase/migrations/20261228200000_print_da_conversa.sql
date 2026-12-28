-- RN-39: o print da conversa do WhatsApp, lido pelo Pergunte ao Prosa, é mais uma origem de conversa.
-- Só acrescenta um valor à lista; nada muda nas conversas que já existem.
alter table public.conversas drop constraint conversas_origem_check;
alter table public.conversas add constraint conversas_origem_check
  check (origem in ('colada', 'arquivo', 'audio', 'anotacao', 'contato_whatsapp', 'whatsapp', 'resposta_whatsapp', 'print'));
