-- Verificar se a tabela existe, se não, criar
CREATE TABLE IF NOT EXISTS public.opportunity_stage_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  previous_stage TEXT,
  new_stage TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS se não estiver habilitado
ALTER TABLE public.opportunity_stage_history ENABLE ROW LEVEL SECURITY;

-- Remover políticas existentes se houver
DROP POLICY IF EXISTS "Admin can manage all stage history" ON public.opportunity_stage_history;
DROP POLICY IF EXISTS "Organization members can view stage history" ON public.opportunity_stage_history;
DROP POLICY IF EXISTS "Organization members can create stage history" ON public.opportunity_stage_history;

-- Políticas para admins
CREATE POLICY "Admin can manage all stage history" 
ON public.opportunity_stage_history 
FOR ALL 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Políticas para membros da organização
CREATE POLICY "Organization members can view stage history" 
ON public.opportunity_stage_history 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 
    FROM public.opportunities o
    JOIN public.org_members om ON om.org_id = o.org_id
    WHERE o.id = opportunity_stage_history.opportunity_id 
    AND om.user_id = auth.uid()
  )
);

CREATE POLICY "Organization members can create stage history" 
ON public.opportunity_stage_history 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.opportunities o
    JOIN public.org_members om ON om.org_id = o.org_id
    WHERE o.id = opportunity_stage_history.opportunity_id 
    AND om.user_id = auth.uid()
  )
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_opportunity_stage_history_opportunity_id ON public.opportunity_stage_history(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_stage_history_changed_at ON public.opportunity_stage_history(changed_at);
CREATE INDEX IF NOT EXISTS idx_opportunity_stage_history_new_stage ON public.opportunity_stage_history(new_stage);