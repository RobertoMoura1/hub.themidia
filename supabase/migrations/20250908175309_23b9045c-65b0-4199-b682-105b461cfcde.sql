-- Admin can view all leads regardless of user_id
-- Keep existing user-specific RLS intact

-- Ensure RLS is enabled (noop if already enabled)
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Create admin-only SELECT policy based on email
CREATE POLICY "Admin can view all leads"
ON public.leads
FOR SELECT
TO authenticated
USING ((auth.jwt() ->> 'email') = 'themidiamkt@gmail.com');