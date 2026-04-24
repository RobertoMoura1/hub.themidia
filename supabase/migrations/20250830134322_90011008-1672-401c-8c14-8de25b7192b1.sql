-- Add defaults to opportunities table
ALTER TABLE opportunities
  ALTER COLUMN stage SET DEFAULT 'Novo',
  ALTER COLUMN amount SET DEFAULT 0;

-- Add check constraint for valid stage values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.check_constraints
    WHERE constraint_name = 'opportunities_stage_check'
  ) THEN
    ALTER TABLE opportunities
      ADD CONSTRAINT opportunities_stage_check
      CHECK (stage IN ('Novo','Qualificado','Proposta','Negociação','Ganho','Perdido','Fechado'));
  END IF;
END$$;