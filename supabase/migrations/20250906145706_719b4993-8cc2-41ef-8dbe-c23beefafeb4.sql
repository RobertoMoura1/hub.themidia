-- Criar funções RPC para acessar o histórico de oportunidades

CREATE OR REPLACE FUNCTION public.get_opportunity_history(opp_id UUID)
RETURNS TABLE (
  id UUID,
  opportunity_id UUID,
  previous_stage TEXT,
  new_stage TEXT,
  changed_by UUID,
  changed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    h.id,
    h.opportunity_id,
    h.previous_stage,
    h.new_stage,
    h.changed_by,
    h.changed_at,
    h.notes,
    h.created_at
  FROM public.opportunity_stage_history h
  WHERE h.opportunity_id = opp_id
  ORDER BY h.changed_at ASC;
$$;

CREATE OR REPLACE FUNCTION public.get_stage_analytics()
RETURNS TABLE (
  stage_from TEXT,
  stage_to TEXT,
  transition_count BIGINT,
  avg_days_in_stage NUMERIC,
  conversion_rate NUMERIC
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  WITH stage_transitions AS (
    SELECT 
      previous_stage,
      new_stage,
      opportunity_id,
      changed_at,
      LAG(changed_at) OVER (
        PARTITION BY opportunity_id 
        ORDER BY changed_at
      ) as prev_changed_at
    FROM public.opportunity_stage_history
    WHERE previous_stage IS NOT NULL
  ),
  transition_metrics AS (
    SELECT 
      previous_stage as stage_from,
      new_stage as stage_to,
      COUNT(*) as transition_count,
      COUNT(DISTINCT opportunity_id) as unique_opportunities,
      AVG(
        CASE 
          WHEN prev_changed_at IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (changed_at - prev_changed_at)) / 86400.0
          ELSE NULL
        END
      ) as avg_days_in_stage
    FROM stage_transitions
    GROUP BY previous_stage, new_stage
  )
  SELECT 
    stage_from,
    stage_to,
    transition_count,
    COALESCE(avg_days_in_stage, 0) as avg_days_in_stage,
    CASE 
      WHEN transition_count > 0 
      THEN (unique_opportunities::NUMERIC / transition_count::NUMERIC) * 100
      ELSE 0
    END as conversion_rate
  FROM transition_metrics
  ORDER BY transition_count DESC;
$$;