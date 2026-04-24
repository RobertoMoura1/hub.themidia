-- Fix security issue: Add RLS policy for 'lead' table
-- The table has RLS enabled but no policies, which means no one can access the data
-- Create a basic policy for the lead table to allow access
-- Since this appears to be a legacy table, we'll create a simple policy

CREATE POLICY "Allow authenticated users to access leads" 
ON public.lead 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);