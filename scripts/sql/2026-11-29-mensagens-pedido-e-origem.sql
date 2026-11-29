-- Mensagens: «O que procura?», os campos das landing pages e a origem do contacto.
--
-- Para correr no Neon (SQL Editor), uma vez. Pode correr-se de novo sem efeito:
-- cada passo só faz o que ainda não estiver feito.
--
-- 1. As três landing pages das campanhas passam a ser origens das mensagens.
-- 2. «O que procura?»: proposta, parceria ou emprego (só a proposta conta
--    como conversão e abre negócio no Pipedrive).
-- 3. O que as landing pages perguntam a mais: orçamento e interesses.
-- 4. A origem do contacto: UTM, gclid, site de onde veio e página de entrada.

ALTER TYPE public.enum_messages_origin ADD VALUE IF NOT EXISTS 'lp-marketing';
ALTER TYPE public.enum_messages_origin ADD VALUE IF NOT EXISTS 'lp-paid-media';
ALTER TYPE public.enum_messages_origin ADD VALUE IF NOT EXISTS 'lp-ia';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_messages_pedido') THEN
    CREATE TYPE public.enum_messages_pedido AS ENUM ('proposta', 'parceria', 'emprego');
  END IF;
END
$$;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS pedido public.enum_messages_pedido,
  ADD COLUMN IF NOT EXISTS budget character varying,
  ADD COLUMN IF NOT EXISTS services character varying,
  ADD COLUMN IF NOT EXISTS utm_source character varying,
  ADD COLUMN IF NOT EXISTS utm_medium character varying,
  ADD COLUMN IF NOT EXISTS utm_campaign character varying,
  ADD COLUMN IF NOT EXISTS utm_term character varying,
  ADD COLUMN IF NOT EXISTS utm_content character varying,
  ADD COLUMN IF NOT EXISTS gclid character varying,
  ADD COLUMN IF NOT EXISTS referrer character varying,
  ADD COLUMN IF NOT EXISTS landing_page character varying;
