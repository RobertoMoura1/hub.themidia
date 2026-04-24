-- Create daily_sales table for manual sales tracking
CREATE TABLE public.daily_sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  total_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Enable Row Level Security
ALTER TABLE public.daily_sales ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own sales" 
ON public.daily_sales 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sales" 
ON public.daily_sales 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sales" 
ON public.daily_sales 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sales" 
ON public.daily_sales 
FOR DELETE 
USING (auth.uid() = user_id);

-- Admin policies
CREATE POLICY "Admin can view all sales" 
ON public.daily_sales 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert sales" 
ON public.daily_sales 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update all sales" 
ON public.daily_sales 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete all sales" 
ON public.daily_sales 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_daily_sales_updated_at
BEFORE UPDATE ON public.daily_sales
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();