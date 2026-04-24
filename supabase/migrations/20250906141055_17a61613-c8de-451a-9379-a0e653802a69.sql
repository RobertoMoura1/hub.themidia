-- Remove unique constraint from contact column to allow multiple opportunities with same contact
ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_contact_key;