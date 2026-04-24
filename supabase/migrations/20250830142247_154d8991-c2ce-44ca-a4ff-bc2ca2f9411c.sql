-- Enable RLS on leads table
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- RLS policies for leads table
-- Admin can manage all leads
CREATE POLICY "Admin can delete all leads" 
ON public.leads 
FOR DELETE
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert leads" 
ON public.leads 
FOR INSERT
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update all leads" 
ON public.leads 
FOR UPDATE
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can view all leads" 
ON public.leads 
FOR SELECT
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Anyone can create leads (for webhook integration)
CREATE POLICY "Anyone can create leads" 
ON public.leads 
FOR INSERT
WITH CHECK (true);

-- Anyone can view leads (for webhook integration)  
CREATE POLICY "Anyone can view leads" 
ON public.leads 
FOR SELECT
USING (true);