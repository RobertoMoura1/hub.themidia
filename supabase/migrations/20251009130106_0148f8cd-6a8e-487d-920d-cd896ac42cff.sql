-- Add thumbnail_url column to training_modules table
ALTER TABLE public.training_modules 
ADD COLUMN IF NOT EXISTS thumbnail_url text;

-- Add thumbnail_url column to training_lessons table
ALTER TABLE public.training_lessons 
ADD COLUMN IF NOT EXISTS thumbnail_url text;