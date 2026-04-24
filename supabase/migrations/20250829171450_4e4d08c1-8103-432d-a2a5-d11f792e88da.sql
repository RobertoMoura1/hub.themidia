-- Create a security definer function to check org membership safely
CREATE OR REPLACE FUNCTION public.is_org_member(_org_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.org_members 
    WHERE org_id = _org_id 
    AND user_id = _user_id
  )
$$;

-- Drop the problematic policy and recreate it using the function
DROP POLICY IF EXISTS "Organization members can invite others" ON public.org_members;

CREATE POLICY "Organization members can invite others"
ON public.org_members
FOR INSERT
WITH CHECK (public.is_org_member(org_id, auth.uid()));

-- Also fix the other policies that might have similar issues
DROP POLICY IF EXISTS "Users can view their org memberships" ON public.org_members;

CREATE POLICY "Users can view their org memberships"
ON public.org_members
FOR SELECT
USING (
  user_id = auth.uid() 
  OR public.is_org_member(org_id, auth.uid())
);