-- Remove unique constraint on opportunities.title
ALTER TABLE public.opportunities
  DROP CONSTRAINT IF EXISTS opportunities_title_key;