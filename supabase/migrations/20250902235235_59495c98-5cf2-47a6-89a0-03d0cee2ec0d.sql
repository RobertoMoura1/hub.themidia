-- Add webhook_vendas field to cliente_settings table
ALTER TABLE public.cliente_settings 
ADD COLUMN webhook_vendas text DEFAULT 'https://automacao2.themidiamarketing.com.br/webhook/';