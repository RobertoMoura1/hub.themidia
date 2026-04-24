-- Limpar duplicações de forma mais cuidadosa

-- Primeiro, remover oportunidades duplicadas para evitar constraint violations
DELETE FROM opportunities 
WHERE id IN (
  SELECT id 
  FROM (
    SELECT id, 
           ROW_NUMBER() OVER (PARTITION BY lead_id ORDER BY created_at DESC) as rn
    FROM opportunities
  ) ranked
  WHERE rn > 1
);

-- Agora remover leads duplicados baseado no telefone/lead_number
WITH duplicate_leads AS (
  SELECT 
    COALESCE(REPLACE(phone, '@s.whatsapp.net', ''), REPLACE(lead_number, '@s.whatsapp.net', '')) as clean_phone,
    COALESCE(name, lead_name) as clean_name,
    ARRAY_AGG(id ORDER BY created_at ASC) as lead_ids
  FROM leads
  WHERE (phone IS NOT NULL OR lead_number IS NOT NULL)
  AND (name IS NOT NULL OR lead_name IS NOT NULL)
  GROUP BY 
    COALESCE(REPLACE(phone, '@s.whatsapp.net', ''), REPLACE(lead_number, '@s.whatsapp.net', '')),
    COALESCE(name, lead_name)
  HAVING COUNT(*) > 1
)
DELETE FROM leads 
WHERE id IN (
  SELECT unnest(lead_ids[2:]) 
  FROM duplicate_leads
);