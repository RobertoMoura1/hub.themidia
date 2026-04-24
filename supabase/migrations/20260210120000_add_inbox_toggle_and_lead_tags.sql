-- Add inbox visibility flag to client settings
ALTER TABLE public.cliente_settings
  ADD COLUMN IF NOT EXISTS inbox_ativo boolean DEFAULT true;

UPDATE public.cliente_settings
  SET inbox_ativo = true
  WHERE inbox_ativo IS NULL;

-- Add tags column to leads for qualification labeling
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[];

UPDATE public.leads
  SET tags = '{}'::text[]
  WHERE tags IS NULL;
