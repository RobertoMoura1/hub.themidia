-- Create content_calendar table for editorial calendar
CREATE TABLE public.content_calendar (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  channel TEXT,
  retina_tag TEXT,
  editorial_line TEXT,
  format TEXT,
  form TEXT,
  publish_date DATE NOT NULL,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'Criar arte',
  content_folder TEXT,
  image_text TEXT,
  responsible TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.content_calendar ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own content" 
ON public.content_calendar 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own content" 
ON public.content_calendar 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own content" 
ON public.content_calendar 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own content" 
ON public.content_calendar 
FOR DELETE 
USING (auth.uid() = user_id);

-- Admin policies
CREATE POLICY "Admin can view all content" 
ON public.content_calendar 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert content" 
ON public.content_calendar 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update all content" 
ON public.content_calendar 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete all content" 
ON public.content_calendar 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_content_calendar_updated_at
BEFORE UPDATE ON public.content_calendar
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();