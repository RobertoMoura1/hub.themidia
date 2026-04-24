import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export function useClientManagement() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const approveClient = async (clientId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('clientes')
        .update({ aprovado: true })
        .eq('id', clientId);

      if (error) throw error;

      toast({
        title: "Cliente aprovado",
        description: "O cliente foi aprovado com sucesso.",
      });

      return { success: true };
    } catch (error) {
      console.error('Error approving client:', error);
      toast({
        title: "Erro ao aprovar cliente",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  const rejectClient = async (clientId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('clientes')
        .update({ aprovado: false })
        .eq('id', clientId);

      if (error) throw error;

      toast({
        title: "Cliente rejeitado",
        description: "A aprovação do cliente foi removida.",
      });

      return { success: true };
    } catch (error) {
      console.error('Error rejecting client:', error);
      toast({
        title: "Erro ao rejeitar cliente",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
      return { success: false };
    } finally {
      setLoading(false);
    }
  };

  return {
    approveClient,
    rejectClient,
    loading
  };
}