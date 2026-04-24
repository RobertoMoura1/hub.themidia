-- Complete the inbox_messages column setup that was cut off
ALTER TABLE public.inbox_messages
  ADD COLUMN IF NOT EXISTS client_number text,
  ADD COLUMN IF NOT EXISTS lead_number   text,
  ADD COLUMN IF NOT EXISTS lead_name     text,
  ADD COLUMN IF NOT EXISTS direction     text;

-- Rename the existing 'message' column to 'body' to match webhook expectation
-- Or add 'body' column if using different field names
ALTER TABLE public.inbox_messages 
  ADD COLUMN IF NOT EXISTS body text;

-- Update existing records to use 'body' if we have 'message' data
UPDATE public.inbox_messages 
SET body = message 
WHERE body IS NULL AND message IS NOT NULL;