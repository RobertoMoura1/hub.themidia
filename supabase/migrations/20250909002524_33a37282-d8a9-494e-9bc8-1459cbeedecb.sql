-- Ensure opportunities get email_id automatically from the current JWT email
DO $$ BEGIN
  -- Drop if exists to keep migration idempotent
  IF EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'set_opportunities_email_id'
  ) THEN
    DROP TRIGGER set_opportunities_email_id ON public.opportunities;
  END IF;
END $$;

CREATE TRIGGER set_opportunities_email_id
BEFORE INSERT ON public.opportunities
FOR EACH ROW
EXECUTE FUNCTION public.set_email_id();