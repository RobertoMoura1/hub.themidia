import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface RevenueData {
  id: number;
  data: string;
  purchases: number;
  purchase_value: number;
  created_at: string;
}

export function useRevenueData() {
  const [data, setData] = useState<RevenueData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: revenueData, error } = await supabase
        .from('dados_planilha_faturamento')
        .select('*')
        .order('data', { ascending: false });

      if (error) throw error;

      setData(revenueData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Calcular totais dos dados da planilha
  const totals = data.reduce(
    (acc, item) => ({
      totalPurchases: acc.totalPurchases + (item.purchases || 0),
      totalRevenue: acc.totalRevenue + (item.purchase_value || 0),
    }),
    { totalPurchases: 0, totalRevenue: 0 }
  );

  const averageTicket = totals.totalPurchases > 0 ? totals.totalRevenue / totals.totalPurchases : 0;

  return {
    data,
    loading,
    error,
    totals: {
      ...totals,
      averageTicket,
    },
    refetch: fetchData,
  };
}