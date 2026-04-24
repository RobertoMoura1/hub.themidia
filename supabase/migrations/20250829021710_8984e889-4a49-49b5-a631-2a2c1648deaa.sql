-- Make user_id optional in inbox_messages table
ALTER TABLE public.inbox_messages 
ALTER COLUMN user_id DROP NOT NULL;

-- Update RLS policies to not filter by user_id
DROP POLICY IF EXISTS "Users can view their own inbox messages" ON public.inbox_messages;
DROP POLICY IF EXISTS "Users can update their own inbox messages" ON public.inbox_messages;

-- Create new policies that allow access without user_id filtering
CREATE POLICY "Anyone can view inbox messages" 
ON public.inbox_messages 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can update inbox messages" 
ON public.inbox_messages 
FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can insert inbox messages" 
ON public.inbox_messages 
FOR INSERT 
WITH CHECK (true);