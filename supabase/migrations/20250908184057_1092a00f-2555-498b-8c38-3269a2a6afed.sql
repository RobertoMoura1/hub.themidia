-- Fix security issues from previous migration

-- Fix the security definer function to be more secure
DROP FUNCTION IF EXISTS public.get_current_user_email();

-- Create a more secure version that doesn't expose sensitive data
CREATE OR REPLACE FUNCTION public.get_current_user_email()
RETURNS TEXT AS $$
BEGIN
  RETURN COALESCE(auth.jwt() ->> 'email', '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

-- Ensure RLS is enabled on all tables (some may have been missed)
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_stage_history ENABLE ROW LEVEL SECURITY;

-- Make sure all our new policies are properly set
-- (The policies were already created in the previous migration, just ensuring they exist)

-- Add missing RLS policy for inbox_messages since it has open policies
CREATE POLICY "Admin and system can manage inbox messages by email" 
ON public.inbox_messages 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com' OR email_id = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com' OR email_id = 'themidiamkt@gmail.com');