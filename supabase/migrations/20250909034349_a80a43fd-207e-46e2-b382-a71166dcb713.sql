-- Ensure RLS is enabled on cliente_settings
ALTER TABLE public.cliente_settings ENABLE ROW LEVEL SECURITY;

-- Allow admins to manage all client settings
DROP POLICY IF EXISTS "Admins can manage all client settings" ON public.cliente_settings;
CREATE POLICY "Admins can manage all client settings"
ON public.cliente_settings
FOR ALL
TO authenticated
USING ( public.has_role(auth.uid(), 'admin'::app_role) )
WITH CHECK ( public.has_role(auth.uid(), 'admin'::app_role) );