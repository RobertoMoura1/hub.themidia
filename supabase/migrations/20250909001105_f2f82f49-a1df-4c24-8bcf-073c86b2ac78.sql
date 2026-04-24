-- Allow null values for expected_date in opportunities
ALTER TABLE public.opportunities
ALTER COLUMN expected_date DROP NOT NULL;