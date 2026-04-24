-- Create default organization for admin user
DO $$
DECLARE
    admin_user_id uuid;
    org_id uuid;
BEGIN
    -- Get admin user ID
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'themidiamkt@gmail.com' 
    LIMIT 1;

    -- Only proceed if admin user exists and doesn't have an organization
    IF admin_user_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.org_members WHERE user_id = admin_user_id
    ) THEN
        -- Create organization
        INSERT INTO public.organizations (name) 
        VALUES ('Mídia Marketing') 
        RETURNING id INTO org_id;

        -- Add admin to organization
        INSERT INTO public.org_members (user_id, org_id, role)
        VALUES (admin_user_id, org_id, 'owner');
    END IF;
END $$;