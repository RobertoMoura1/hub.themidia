import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface DailySale {
  id: string;
  user_id: string;
  email_id: string | null;
  date: string;
  quantity: number;
  total_value: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useDailySales() {
  const [sales, setSales] = useState<DailySale[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSales = async () => {
    try {
      const { data, error } = await supabase
        .from('daily_sales')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setSales(data || []);
    } catch (error) {
      console.error('Error fetching sales:', error);
      toast({
        title: "Erro ao carregar vendas",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addOrUpdateSale = async (saleData: {
    date: string;
    quantity: number;
    total_value: number;
    notes?: string;
  }) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      
      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase
        .from('daily_sales')
        .upsert({
          user_id: user.user.id,
          date: saleData.date,
          quantity: saleData.quantity,
          total_value: saleData.total_value,
          notes: saleData.notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Update local state
      setSales(prev => {
        const existing = prev.find(s => s.date === saleData.date);
        if (existing) {
          return prev.map(s => s.id === existing.id ? data : s);
        } else {
          return [data, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        }
      });

      toast({
        title: "Venda registrada",
        description: "Dados de venda salvos com sucesso.",
      });

      return data;
    } catch (error) {
      console.error('Error saving sale:', error);
      toast({
        title: "Erro ao salvar venda",
        description: "Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    }
  };

  const deleteSale = async (saleId: string) => {
    try {
      const { error } = await supabase
        .from('daily_sales')
        .delete()
        .eq('id', saleId);

      if (error) throw error;

      setSales(prev => prev.filter(s => s.id !== saleId));

      toast({
        title: "Venda removida",
        description: "Registro de venda excluído com sucesso.",
      });
    } catch (error) {
      console.error('Error deleting sale:', error);
      toast({
        title: "Erro ao excluir venda",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  return {
    sales,
    loading,
    addOrUpdateSale,
    deleteSale,
    refetch: fetchSales
  };
}