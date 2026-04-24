-- Add data_vencimento field to cliente_settings table
ALTER TABLE public.cliente_settings 
ADD COLUMN data_vencimento date;