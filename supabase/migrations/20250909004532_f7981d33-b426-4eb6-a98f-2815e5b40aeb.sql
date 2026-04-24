-- Rebuild clientes from auth.users and keep cliente_settings linked (using valid tipo_negocio values)
BEGIN;

CREATE TEMP TABLE tmp_old_clients ON COMMIT DROP AS
SELECT id AS old_id, user_id, email FROM public.clientes;

DELETE FROM public.clientes;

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
    COALESCE(NULLIF(split_part(u.email, '@', 1), ''), 'usuario') AS responsavel,
    'Empresa de ' || COALESCE(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1)) AS nome_empresa,
    'outro'::text AS tipo_negocio,
    CASE WHEN u.email = 'themidiamkt@gmail.com' THEN true ELSE false END AS aprovado
  FROM auth.users u
  WHERE u.email IS NOT NULL
  RETURNING id, user_id, email
)
UPDATE public.cliente_settings cs
SET cliente_id = nc.id
FROM tmp_old_clients toc
JOIN new_clients nc ON nc.user_id = toc.user_id
WHERE cs.cliente_id = toc.old_id;

COMMIT;