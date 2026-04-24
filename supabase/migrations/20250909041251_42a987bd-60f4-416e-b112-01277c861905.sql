-- 1) Helper to normalize phone numbers (removes @s.whatsapp.net and non-digits)
CREATE OR REPLACE FUNCTION public.normalize_phone(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT NULLIF(
    regexp_replace(replace(replace(COALESCE(input, ''), '@s.whatsapp.net', ''), ' ', ''), '[^0-9]', '', 'g')
  , '');
$$;

-- 2) Column to store normalized phone for de-duplication
ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS normalized_phone text;

-- 3) Trigger function to keep normalized_phone updated
CREATE OR REPLACE FUNCTION public.set_normalized_phone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.normalized_phone := COALESCE(public.normalize_phone(NEW.phone), public.normalize_phone(NEW.lead_number));
  RETURN NEW;
END;
$$;

-- 4) Backfill existing rows
UPDATE public.leads
SET normalized_phone = COALESCE(public.normalize_phone(phone), public.normalize_phone(lead_number))
WHERE normalized_phone IS NULL;

-- 5) Remove duplicates keeping the earliest by created_at per (email_id, normalized_phone)
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY COALESCE(email_id, ''), normalized_phone
           ORDER BY created_at
         ) AS rn
  FROM public.leads
  WHERE normalized_phone IS NOT NULL
)
DELETE FROM public.leads
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- 6) Add unique index to prevent future duplicates per user/email
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'uniq_leads_email_normalized_phone'
  ) THEN
    CREATE UNIQUE INDEX uniq_leads_email_normalized_phone
    ON public.leads (COALESCE(email_id, ''), normalized_phone)
    WHERE normalized_phone IS NOT NULL;
  END IF;
END $$;

-- 7) Attach trigger to maintain normalized_phone
DROP TRIGGER IF EXISTS set_leads_normalized_phone ON public.leads;
CREATE TRIGGER set_leads_normalized_phone
BEFORE INSERT OR UPDATE ON public.leads
FOR EACH ROW EXECUTE FUNCTION public.set_normalized_phone();