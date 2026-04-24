-- Add quality feedback field to opportunities table
ALTER TABLE public.opportunities 
ADD COLUMN quality_feedback text 
CHECK (quality_feedback IN ('qualificado', 'fraco', 'negociacao', 'ganho'));

-- Add index for performance on quality feedback queries
CREATE INDEX idx_opportunities_quality_feedback ON public.opportunities(quality_feedback);

-- Add source field to opportunities for better reporting (if not exists)
ALTER TABLE public.opportunities 
ADD COLUMN IF NOT EXISTS source text;