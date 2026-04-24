import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RegisteredUser {
  id: string;
  email: string;
  nome_empresa: string;
  responsavel: string;
  aprovado: boolean;
  created_at: string;
  cliente_settings?: {
    fb_ad_account_id: string | null;
  }[];
}

export function useRegisteredUsers() {
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('clientes')
        .select(`
          id, 
          email, 
          nome_empresa, 
          responsavel, 
          aprovado, 
          created_at,
          cliente_settings(fb_ad_account_id)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Erro ao carregar usuários",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return {
    users,
    loading,
    refetch: fetchUsers
  };
}