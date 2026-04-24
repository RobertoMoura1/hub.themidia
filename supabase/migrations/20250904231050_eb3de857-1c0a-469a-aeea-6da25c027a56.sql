-- Remove leads with empty or null phone numbers
DELETE FROM public.leads
WHERE phone IS NULL OR btrim(phone) = '';
