-- Remove the stage check constraint from opportunities table
ALTER TABLE public.opportunities DROP CONSTRAINT opportunities_stage_check;