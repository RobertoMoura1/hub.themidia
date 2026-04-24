-- Add client audrei@themidiamarketing.com.br to clientes table
-- First check if email already exists, if not insert
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.clientes WHERE email = 'audrei@themidiamarketing.com.br') THEN
        INSERT INTO public.clientes (
            email,
            responsavel,
            nome_empresa,
            tipo_negocio,
            aprovado
        ) VALUES (
            'audrei@themidiamarketing.com.br',
            'Audrei',
            'The Midia Marketing',
            'Marketing Digital',
            true
        );
    ELSE
        -- Update existing record to ensure it's approved
        UPDATE public.clientes 
        SET aprovado = true, updated_at = now()
        WHERE email = 'audrei@themidiamarketing.com.br';
    END IF;
END $$;