-- Create table for training courses
CREATE TABLE public.training_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for course modules
CREATE TABLE public.training_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.training_courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for module lessons
CREATE TABLE public.training_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES public.training_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  duration_minutes INTEGER,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for platform access guides
CREATE TABLE public.platform_access_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_name TEXT NOT NULL,
  guide_title TEXT NOT NULL,
  guide_content TEXT NOT NULL,
  platform_icon TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.training_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_access_guides ENABLE ROW LEVEL SECURITY;

-- RLS Policies for training_courses
CREATE POLICY "Approved clients can view courses"
  ON public.training_courses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes
      WHERE user_id = auth.uid() AND aprovado = true
    ) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Only admins can manage courses"
  ON public.training_courses FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for training_modules
CREATE POLICY "Approved clients can view modules"
  ON public.training_modules FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes
      WHERE user_id = auth.uid() AND aprovado = true
    ) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Only admins can manage modules"
  ON public.training_modules FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for training_lessons
CREATE POLICY "Approved clients can view lessons"
  ON public.training_lessons FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes
      WHERE user_id = auth.uid() AND aprovado = true
    ) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Only admins can manage lessons"
  ON public.training_lessons FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for platform_access_guides
CREATE POLICY "Approved clients can view platform guides"
  ON public.platform_access_guides FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.clientes
      WHERE user_id = auth.uid() AND aprovado = true
    ) OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Only admins can manage platform guides"
  ON public.platform_access_guides FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create triggers for updated_at
CREATE TRIGGER update_training_courses_updated_at
  BEFORE UPDATE ON public.training_courses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_training_modules_updated_at
  BEFORE UPDATE ON public.training_modules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_training_lessons_updated_at
  BEFORE UPDATE ON public.training_lessons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_platform_access_guides_updated_at
  BEFORE UPDATE ON public.platform_access_guides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();