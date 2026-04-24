-- Rebuild clientes from auth.users and keep cliente_settings linked
-- Wrap in a transaction for safety
BEGIN;

-- Preserve old mapping of clientes -> user
CREATE TEMP TABLE tmp_old_clients ON COMMIT DROP AS
SELECT id AS old_id, user_id, email FROM public.clientes;

-- Clear existing clients
DELETE FROM public.clientes;

-- Insert one cliente per auth user
WITH new_clients AS (
  INSERT INTO public.clientes (
    user_id,
    email,
    responsavel,
    nome_empresa,
    tipo_negocio,
    aprovado
  )
  SELECT 
    u.id AS user_id,
    u.email AS email,
    COALESCE(NULLIF(split_part(u.email, '@', 1), ''), 'Usuario') AS responsavel,
    'Empresa de ' || COALESCE(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1)) AS nome_empresa,
    'Não especificado' AS tipo_negocio,
    CASE WHEN u.email = 'themidiamkt@gmail.com' THEN true ELSE false END AS aprovado
  FROM auth.users u
  WHERE u.email IS NOT NULL
  RETURNING id, user_id, email
)
-- Re-associate existing cliente_settings to the new cliente ids
UPDATE public.cliente_settings cs
SET cliente_id = nc.id
FROM tmp_old_clients toc
JOIN new_clients nc ON nc.user_id = toc.user_id
WHERE cs.cliente_id = toc.old_id;

COMMIT;