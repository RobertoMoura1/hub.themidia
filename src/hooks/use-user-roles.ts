import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useUserRoles() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserRole = async () => {
      if (!user) {
        setIsAdmin(false);
        setIsClient(false);
        setLoading(false);
        return;
      }

      try {
        // Check if user is admin (themidiamkt@gmail.com)
        const adminStatus = user.email === 'themidiamkt@gmail.com';
        setIsAdmin(adminStatus);

        if (!adminStatus) {
          // Check if user is an approved client
          const { data: cliente, error } = await supabase
            .from('clientes')
            .select('aprovado')
            .eq('user_id', user.id)
            .single();

          if (!error && cliente) {
            setIsClient(cliente.aprovado);
          }
        }
      } catch (error) {
        console.error('Error checking user role:', error);
      } finally {
        setLoading(false);
      }
    };

    checkUserRole();
  }, [user]);

  return {
    isAdmin,
    isClient,
    loading,
    userEmail: user?.email
  };
}