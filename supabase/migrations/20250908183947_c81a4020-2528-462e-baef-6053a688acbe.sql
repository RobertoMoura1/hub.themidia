-- Add email_id field to main tables for universal client filtering

-- Create function to get current user email
CREATE OR REPLACE FUNCTION public.get_current_user_email()
RETURNS TEXT AS $$
  SELECT COALESCE(auth.jwt() ->> 'email', '')
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;

-- Add email_id to opportunities table
ALTER TABLE public.opportunities ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to leads table  
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to content_calendar table
ALTER TABLE public.content_calendar ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to daily_sales table
ALTER TABLE public.daily_sales ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to inbox_messages table
ALTER TABLE public.inbox_messages ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to stage_configs table
ALTER TABLE public.stage_configs ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Add email_id to opportunity_stage_history table
ALTER TABLE public.opportunity_stage_history ADD COLUMN IF NOT EXISTS email_id TEXT;

-- Create trigger function to auto-populate email_id
CREATE OR REPLACE FUNCTION public.set_email_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email_id IS NULL OR NEW.email_id = '' THEN
    NEW.email_id := public.get_current_user_email();
  END IF;
  RETURN NEW;
END;
$$;

-- Add triggers to auto-populate email_id on insert/update
CREATE TRIGGER set_opportunities_email_id
  BEFORE INSERT OR UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

CREATE TRIGGER set_leads_email_id
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

CREATE TRIGGER set_content_calendar_email_id
  BEFORE INSERT OR UPDATE ON public.content_calendar
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

CREATE TRIGGER set_daily_sales_email_id
  BEFORE INSERT OR UPDATE ON public.daily_sales
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

CREATE TRIGGER set_stage_configs_email_id
  BEFORE INSERT OR UPDATE ON public.stage_configs
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

CREATE TRIGGER set_opportunity_history_email_id
  BEFORE INSERT OR UPDATE ON public.opportunity_stage_history
  FOR EACH ROW EXECUTE FUNCTION public.set_email_id();

-- Migrate existing data by populating email_id based on user_id
UPDATE public.opportunities 
SET email_id = (
  SELECT email FROM auth.users WHERE id = opportunities.user_id
) WHERE email_id IS NULL;

UPDATE public.leads 
SET email_id = (
  SELECT email FROM auth.users WHERE id = leads.user_id
) WHERE email_id IS NULL;

UPDATE public.content_calendar 
SET email_id = (
  SELECT email FROM auth.users WHERE id = content_calendar.user_id
) WHERE email_id IS NULL;

UPDATE public.daily_sales 
SET email_id = (
  SELECT email FROM auth.users WHERE id = daily_sales.user_id
) WHERE email_id IS NULL;

UPDATE public.stage_configs 
SET email_id = (
  SELECT email FROM auth.users WHERE id = stage_configs.user_id
) WHERE email_id IS NULL;

UPDATE public.opportunity_stage_history 
SET email_id = (
  SELECT email FROM auth.users WHERE id = opportunity_stage_history.changed_by
) WHERE email_id IS NULL;

-- Update RLS policies to use email_id as primary filter

-- Drop existing policies for opportunities
DROP POLICY IF EXISTS "Users can only access their own opportunities" ON public.opportunities;
DROP POLICY IF EXISTS "Admin can view all opportunities" ON public.opportunities;

-- Create new email-based policies for opportunities
CREATE POLICY "Users can access their own opportunities by email" 
ON public.opportunities 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Drop existing policies for leads
DROP POLICY IF EXISTS "Users can only access their own leads" ON public.leads;
DROP POLICY IF EXISTS "Admin can view all leads" ON public.leads;

-- Create new email-based policies for leads
CREATE POLICY "Users can access their own leads by email" 
ON public.leads 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Drop existing policies for content_calendar
DROP POLICY IF EXISTS "Users can only access their own content calendar" ON public.content_calendar;

-- Create new email-based policies for content_calendar
CREATE POLICY "Users can access their own content calendar by email" 
ON public.content_calendar 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Drop existing policies for daily_sales
DROP POLICY IF EXISTS "Users can only access their own daily sales" ON public.daily_sales;

-- Create new email-based policies for daily_sales
CREATE POLICY "Users can access their own daily sales by email" 
ON public.daily_sales 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Drop existing policies for stage_configs
DROP POLICY IF EXISTS "Users can only access their own stage configs" ON public.stage_configs;

-- Create new email-based policies for stage_configs
CREATE POLICY "Users can access their own stage configs by email" 
ON public.stage_configs 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Drop existing policies for opportunity_stage_history
DROP POLICY IF EXISTS "Users can only access their own opportunity history" ON public.opportunity_stage_history;

-- Create new email-based policies for opportunity_stage_history
CREATE POLICY "Users can access their own opportunity history by email" 
ON public.opportunity_stage_history 
FOR ALL 
USING (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com')
WITH CHECK (email_id = auth.jwt() ->> 'email' OR auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

-- Set default email_id for inbox_messages to admin email
UPDATE public.inbox_messages 
SET email_id = 'themidiamkt@gmail.com' 
WHERE email_id IS NULL;