-- First, normalize existing stage data to match the expected values
UPDATE opportunities 
SET stage = CASE 
  WHEN LOWER(stage) = 'novo' THEN 'Novo'
  WHEN LOWER(stage) = 'qualificado' THEN 'Qualificado' 
  WHEN LOWER(stage) = 'proposta' THEN 'Proposta'
  WHEN LOWER(stage) = 'negociacao' OR LOWER(stage) = 'negociação' THEN 'Negociação'
  WHEN LOWER(stage) = 'ganho' THEN 'Ganho'
  WHEN LOWER(stage) = 'perdido' THEN 'Perdido'
  WHEN LOWER(stage) = 'fechado' THEN 'Fechado'
  ELSE 'Novo'  -- Default fallback
END
WHERE stage NOT IN ('Novo','Qualificado','Proposta','Negociação','Ganho','Perdido','Fechado');

-- Add defaults to opportunities table
ALTER TABLE opportunities
  ALTER COLUMN stage SET DEFAULT 'Novo',
  ALTER COLUMN amount SET DEFAULT 0;

-- Add check constraint for valid stage values
ALTER TABLE opportunities
  ADD CONSTRAINT opportunities_stage_check
  CHECK (stage IN ('Novo','Qualificado','Proposta','Negociação','Ganho','Perdido','Fechado'));