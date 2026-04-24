-- Add client audrei@themidiamarketing.com.br to clientes table
INSERT INTO public.clientes (
  email,
  responsavel,
  nome_empresa,
  tipo_negocio,
  aprovado
) VALUES (
  'audrei@themidiamarketing.com.br',
  'Audrei',
  'The Midia Marketing',
  'Marketing Digital',
  true
)
ON CONFLICT (email) DO UPDATE SET
  aprovado = true,
  updated_at = now();