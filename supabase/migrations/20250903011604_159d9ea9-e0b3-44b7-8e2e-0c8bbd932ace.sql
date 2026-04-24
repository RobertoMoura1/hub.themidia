-- Add RLS policy for users to insert their own cliente_settings
CREATE POLICY "Users can insert own cliente_settings" 
ON public.cliente_settings 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.clientes 
    WHERE clientes.id = cliente_settings.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);

-- Add RLS policy for users to update their own cliente_settings  
CREATE POLICY "Users can update own cliente_settings"
ON public.cliente_settings
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 
    FROM public.clientes 
    WHERE clientes.id = cliente_settings.cliente_id 
    AND clientes.user_id = auth.uid()
  )
);