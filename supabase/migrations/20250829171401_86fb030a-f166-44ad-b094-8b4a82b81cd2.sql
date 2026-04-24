-- Fix infinite recursion in org_members policies
DROP POLICY IF EXISTS "Organization members can invite others" ON public.org_members;

-- Create a corrected policy that doesn't cause recursion
CREATE POLICY "Organization members can invite others" 
ON public.org_members 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.org_members existing_members 
    WHERE existing_members.org_id = org_members.org_id 
    AND existing_members.user_id = auth.uid()
  )
);