-- Script para limpar duplicações de leads e oportunidades

-- 1. Primeiro, vamos identificar e mesclar leads duplicados
WITH duplicate_leads AS (
  SELECT 
    CASE 
      WHEN phone IS NOT NULL THEN phone
      WHEN lead_number IS NOT NULL THEN REPLACE(lead_number, '@s.whatsapp.net', '')
      ELSE NULL
    END as normalized_phone,
    CASE 
      WHEN name IS NOT NULL THEN name
      WHEN lead_name IS NOT NULL THEN lead_name
      ELSE 'Lead WhatsApp'
    END as normalized_name,
    ARRAY_AGG(id ORDER BY created_at ASC) as lead_ids,
    COUNT(*) as count
  FROM leads
  WHERE 
    (phone IS NOT NULL OR lead_number IS NOT NULL) AND
    (name IS NOT NULL OR lead_name IS NOT NULL)
  GROUP BY 
    CASE 
      WHEN phone IS NOT NULL THEN phone
      WHEN lead_number IS NOT NULL THEN REPLACE(lead_number, '@s.whatsapp.net', '')
      ELSE NULL
    END,
    CASE 
      WHEN name IS NOT NULL THEN name
      WHEN lead_name IS NOT NULL THEN lead_name
      ELSE 'Lead WhatsApp'
    END
  HAVING COUNT(*) > 1
),
lead_merging AS (
  -- Para cada grupo de duplicados, manter o primeiro lead e atualizar oportunidades
  UPDATE opportunities 
  SET lead_id = duplicate_leads.lead_ids[1]
  FROM duplicate_leads
  WHERE opportunities.lead_id = ANY(duplicate_leads.lead_ids[2:])
  RETURNING opportunities.id
)
-- Deletar leads duplicados (manter apenas o primeiro de cada grupo)
DELETE FROM leads 
WHERE id IN (
  SELECT unnest(lead_ids[2:]) 
  FROM duplicate_leads
);

-- 2. Atualizar leads restantes para ter dados consistentes
UPDATE leads 
SET 
  phone = COALESCE(phone, REPLACE(lead_number, '@s.whatsapp.net', '')),
  name = COALESCE(name, lead_name, 'Lead WhatsApp'),
  lead_name = COALESCE(lead_name, name),
  lead_number = CASE 
    WHEN lead_number IS NULL AND phone IS NOT NULL 
    THEN phone || '@s.whatsapp.net'
    ELSE lead_number
  END
WHERE phone IS NULL OR name IS NULL OR lead_name IS NULL;