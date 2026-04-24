-- Fix missing RLS policies for leads table
-- Users can create their own leads (for webhook and app integration)
CREATE POLICY "Users can create their own leads" 
ON public.leads 
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own leads
CREATE POLICY "Users can update their own leads" 
ON public.leads 
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own leads
CREATE POLICY "Users can delete their own leads" 
ON public.leads 
FOR DELETE
USING (auth.uid() = user_id);

-- Users can view their own leads
CREATE POLICY "Users can view their own leads" 
ON public.leads 
FOR SELECT
USING (auth.uid() = user_id);