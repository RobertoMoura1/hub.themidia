-- Add stage column to inbox_messages table
ALTER TABLE public.inbox_messages 
ADD COLUMN stage text DEFAULT 'Novo';

-- Add index for better performance
CREATE INDEX idx_inbox_messages_stage ON public.inbox_messages(stage);