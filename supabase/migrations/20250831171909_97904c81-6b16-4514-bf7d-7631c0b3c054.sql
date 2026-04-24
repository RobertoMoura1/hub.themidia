-- Add missing columns to leads table that the trigger function expects
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS client_number text,
ADD COLUMN IF NOT EXISTS lead_number text;

-- Update the unique constraint to use the new columns
DROP INDEX IF EXISTS uniq_leads_pair;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_leads_pair
  ON public.leads (client_number, lead_number);

-- Also ensure lead_name column exists (it might be mapped to name)
-- If lead_name doesn't exist, we'll use the name column
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS lead_name text;