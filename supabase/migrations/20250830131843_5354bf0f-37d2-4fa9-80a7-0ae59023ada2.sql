-- Set defaults for opportunities and backfill existing records
ALTER TABLE public.opportunities
  ALTER COLUMN stage SET DEFAULT 'Novo';

ALTER TABLE public.opportunities
  ALTER COLUMN amount SET DEFAULT 0;

-- Backfill nulls to ensure pipeline works immediately
UPDATE public.opportunities
SET stage = 'Novo'
WHERE stage IS NULL;

UPDATE public.opportunities
SET amount = 0
WHERE amount IS NULL;