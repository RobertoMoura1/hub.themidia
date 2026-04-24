-- Add steps column to platform_access_guides
ALTER TABLE public.platform_access_guides
ADD COLUMN steps JSONB DEFAULT '[]'::jsonb;

-- Create storage bucket for platform guide images
INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-guides', 'platform-guides', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for platform-guides bucket
CREATE POLICY "Public can view platform guide images"
ON storage.objects FOR SELECT
USING (bucket_id = 'platform-guides');

CREATE POLICY "Admins can upload platform guide images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'platform-guides' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can update platform guide images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'platform-guides' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can delete platform guide images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'platform-guides' 
  AND has_role(auth.uid(), 'admin'::app_role)
);