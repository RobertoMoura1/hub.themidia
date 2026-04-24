-- Create table for WhatsApp inbox messages
CREATE TABLE public.inbox_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  client_number TEXT NOT NULL,
  lead_number TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  body TEXT NOT NULL,
  message_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read_status BOOLEAN NOT NULL DEFAULT false
);

-- Enable Row Level Security
ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;

-- Create policies for inbox messages
CREATE POLICY "Admin can view all inbox messages" 
ON public.inbox_messages 
FOR SELECT 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can insert inbox messages" 
ON public.inbox_messages 
FOR INSERT 
WITH CHECK ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can update all inbox messages" 
ON public.inbox_messages 
FOR UPDATE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Admin can delete all inbox messages" 
ON public.inbox_messages 
FOR DELETE 
USING ((auth.jwt() ->> 'email'::text) = 'themidiamkt@gmail.com'::text);

CREATE POLICY "Users can view their own inbox messages" 
ON public.inbox_messages 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own inbox messages" 
ON public.inbox_messages 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_inbox_messages_updated_at
BEFORE UPDATE ON public.inbox_messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better performance
CREATE INDEX idx_inbox_messages_user_id ON public.inbox_messages(user_id);
CREATE INDEX idx_inbox_messages_client_number ON public.inbox_messages(client_number);
CREATE INDEX idx_inbox_messages_created_at ON public.inbox_messages(created_at DESC);