-- Create table for custom stage configurations
CREATE TABLE public.stage_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  stage_name text NOT NULL,
  stage_color text NOT NULL DEFAULT '#6B7280',
  stage_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, stage_name)
);

-- Enable RLS
ALTER TABLE public.stage_configs ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admin can manage all stage configs"
ON public.stage_configs
FOR ALL
TO authenticated
USING (auth.jwt() ->> 'email' = 'themidiamkt@gmail.com');

CREATE POLICY "Users can view their own stage configs"
ON public.stage_configs
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own stage configs"
ON public.stage_configs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own stage configs"
ON public.stage_configs
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stage configs"
ON public.stage_configs
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_stage_configs_updated_at
  BEFORE UPDATE ON public.stage_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default stages for existing admin user
INSERT INTO public.stage_configs (user_id, stage_name, stage_color, stage_order, is_locked)
SELECT 
  ur.user_id,
  stage_data.name,
  stage_data.color,
  stage_data.order_num,
  stage_data.locked
FROM public.user_roles ur
CROSS JOIN (
  VALUES 
    ('Novo', '#ED0E8B', 1, true),
    ('Qualificado', '#00B2FF', 2, true),
    ('Proposta', '#F3825C', 3, false),
    ('Negociação', '#FFC300', 4, false),
    ('Ganho', '#00D68F', 5, false),
    ('Perdido', '#6B7280', 6, false),
    ('Fechado', '#4C51BF', 7, false)
) AS stage_data(name, color, order_num, locked)
WHERE ur.role = 'admin'::app_role
ON CONFLICT (user_id, stage_name) DO NOTHING;