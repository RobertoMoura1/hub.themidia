-- Corrigir problema de segurança - remover SECURITY DEFINER da view opportunities_with_lead
DROP VIEW IF EXISTS public.opportunities_with_lead;

-- Recriar a view sem SECURITY DEFINER para melhor segurança
CREATE VIEW public.opportunities_with_lead AS
SELECT 
  o.id,
  o.user_id,
  o.org_id,
  o.lead_id,
  o.owner_id,
  o.title,
  o.company,
  o.contact,
  o.amount,
  o.stage,
  o.probability,
  o.expected_date,
  o.source,
  o.notes,
  o.quality_feedback,
  o.created_at,
  o.updated_at,
  l.name as lead_name
FROM public.opportunities o
LEFT JOIN public.leads l ON l.id = o.lead_id;