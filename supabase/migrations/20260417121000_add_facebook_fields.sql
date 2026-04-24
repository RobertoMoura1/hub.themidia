-- Add Facebook Marketing API integration fields to client settings
ALTER TABLE public.cliente_settings
  ADD COLUMN IF NOT EXISTS fb_access_token text,
  ADD COLUMN IF NOT EXISTS fb_ad_account_id text,
  ADD COLUMN IF NOT EXISTS fb_sync_active boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS inbox_ativo boolean DEFAULT true;

-- Add source and cliente_id columns to track data origin and ownership in daily ads data
ALTER TABLE public.dados_planilha_metaads
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'facebook_api',
  ADD COLUMN IF NOT EXISTS cliente_id uuid REFERENCES public.cliente_settings(id);

-- Index for better performance when filtering by source or client
CREATE INDEX IF NOT EXISTS idx_metaads_source ON public.dados_planilha_metaads(source);
CREATE INDEX IF NOT EXISTS idx_metaads_cliente_id ON public.dados_planilha_metaads(cliente_id);
