-- Add support for second payment date in cliente_settings table
ALTER TABLE cliente_settings ADD COLUMN IF NOT EXISTS data_vencimento_2 date;