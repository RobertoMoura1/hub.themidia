-- Add client approval columns to content_calendar table
ALTER TABLE public.content_calendar 
ADD COLUMN client_approval text DEFAULT 'pending' CHECK (client_approval IN ('approved', 'rejected', 'pending')),
ADD COLUMN client_comments text;