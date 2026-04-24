-- Fix RLS policies that are causing permission denied errors
-- Remove policies that reference auth.users table directly

-- Drop problematic policies on clientes table
DROP POLICY IF EXISTS "Admin can delete clients" ON public.clientes;
DROP POLICY IF EXISTS "Admin can update clients" ON public.clientes;
DROP POLICY IF EXISTS "Admin can view all clients" ON public.clientes;

-- Drop problematic policies on cliente_settings table  
DROP POLICY IF EXISTS "Admin can manage all client settings" ON public.cliente_settings;

-- Update policies to use auth.jwt() instead of auth.users
-- These policies work correctly without referencing auth.users

-- The existing policies using auth.jwt() should handle admin access:
-- "Admin can view all clientes" uses ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text)
-- "Admin can update all clientes" uses ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text)  
-- "Admin can delete all clientes" uses ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text)