-- Add new boolean field to inbox_messages table
ALTER TABLE public.inbox_messages 
ADD COLUMN is_new boolean NOT NULL DEFAULT true;

-- Add comment to explain the field
COMMENT ON COLUMN public.inbox_messages.is_new IS 'Indicates if the message is new/unread';