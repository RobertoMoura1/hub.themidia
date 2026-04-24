-- Create organizations table for multi-tenant CRM
CREATE TABLE public.organizations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create org_members table to manage organization membership
CREATE TABLE public.org_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id)
);

-- Add organization columns to opportunities table
ALTER TABLE public.opportunities 
ADD COLUMN org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
ADD COLUMN lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
ADD COLUMN owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Enable RLS on new tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_members ENABLE ROW LEVEL SECURITY;

-- Create organizations policies
CREATE POLICY "Users can view their organization" 
ON public.organizations FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = organizations.id AND user_id = auth.uid()
));

CREATE POLICY "Organization members can update their org" 
ON public.organizations FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = organizations.id AND user_id = auth.uid()
));

-- Create org_members policies
CREATE POLICY "Users can view their org memberships" 
ON public.org_members FOR SELECT 
USING (user_id = auth.uid() OR EXISTS (
  SELECT 1 FROM public.org_members om 
  WHERE om.org_id = org_members.org_id AND om.user_id = auth.uid()
));

CREATE POLICY "Organization members can invite others" 
ON public.org_members FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = org_members.org_id AND user_id = auth.uid()
));

-- Update opportunities RLS policies to be organization-based
DROP POLICY "Users can view their own opportunities" ON public.opportunities;
DROP POLICY "Users can create their own opportunities" ON public.opportunities;
DROP POLICY "Users can update their own opportunities" ON public.opportunities;
DROP POLICY "Users can delete their own opportunities" ON public.opportunities;

CREATE POLICY "Organization members can view opportunities" 
ON public.opportunities FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = opportunities.org_id AND user_id = auth.uid()
));

CREATE POLICY "Organization members can create opportunities" 
ON public.opportunities FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = opportunities.org_id AND user_id = auth.uid()
));

CREATE POLICY "Organization members can update opportunities" 
ON public.opportunities FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = opportunities.org_id AND user_id = auth.uid()
));

CREATE POLICY "Organization members can delete opportunities" 
ON public.opportunities FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM public.org_members 
  WHERE org_id = opportunities.org_id AND user_id = auth.uid()
));

-- Keep admin policies for all tables
CREATE POLICY "Admin can manage organizations" 
ON public.organizations FOR ALL 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can manage org_members" 
ON public.org_members FOR ALL 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Create trigger for updated_at on organizations
CREATE TRIGGER update_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();