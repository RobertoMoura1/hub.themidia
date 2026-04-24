-- Add valor_contrato field to cliente_settings table
ALTER TABLE public.cliente_settings 
ADD COLUMN IF NOT EXISTS valor_contrato numeric DEFAULT 0;