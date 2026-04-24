-- Create leads table for CRM
CREATE TABLE public.leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  company TEXT,
  source TEXT DEFAULT 'inbox',
  status TEXT NOT NULL DEFAULT 'novo',
  notes TEXT,
  assigned_to TEXT,
  last_contact_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own leads" 
ON public.leads 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own leads" 
ON public.leads 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own leads" 
ON public.leads 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own leads" 
ON public.leads 
FOR DELETE 
USING (auth.uid() = user_id);

-- Admin policies
CREATE POLICY "Admin can view all leads" 
ON public.leads 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert leads" 
ON public.leads 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update all leads" 
ON public.leads 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete all leads" 
ON public.leads 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_leads_updated_at
BEFORE UPDATE ON public.leads
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();