-- Criar bucket para armazenar QR codes
INSERT INTO storage.buckets (id, name, public) VALUES ('qr-codes', 'qr-codes', true);

-- Criar política para permitir que usuários vejam QR codes
CREATE POLICY "QR codes are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'qr-codes');

-- Criar política para permitir que usuários façam upload de seus próprios QR codes
CREATE POLICY "Users can upload their own QR codes" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'qr-codes' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Criar política para permitir que usuários atualizem seus próprios QR codes
CREATE POLICY "Users can update their own QR codes" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'qr-codes' AND auth.uid()::text = (storage.foldername(name))[1]);