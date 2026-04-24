import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Campaign {
  id: string;
  name: string;
  platform: 'google' | 'facebook' | 'instagram' | 'outros';
  status: 'ativa' | 'pausada' | 'finalizada';
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  cpc: number;
  cpm: number;
  ctr: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignsData {
  campaigns: Campaign[];
  loading: boolean;
  totalSpent: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  avgCPC: number;
  avgCPM: number;
  avgCTR: number;
}

export function useCampaignsData(): CampaignsData {
  const [data, setData] = useState<CampaignsData>({
    campaigns: [],
    loading: true,
    totalSpent: 0,
    totalImpressions: 0,
    totalClicks: 0,
    totalConversions: 0,
    avgCPC: 0,
    avgCPM: 0,
    avgCTR: 0,
  });

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setData(prev => ({ ...prev, loading: true }));
        
        // Buscar dados até ontem (excluindo hoje)
        const ontem = new Date();
        ontem.setDate(ontem.getDate() - 1);
        const ontemStr = ontem.toISOString().split('T')[0];
        
        const { data: metaAdsData, error } = await supabase
          .from('dados_planilha_metaads')
          .select('*')
          .eq('Day', ontemStr);

        if (error) throw error;

        // Agrupar dados por campanha (apenas campanhas com gasto ontem)
        const campaignsMap = new Map<string, any>();
        
        metaAdsData?.forEach(row => {
          const campaignName = row['Campaign Name'] || 'Campanha sem nome';
          const amountSpent = parseFloat(String(row['Amount Spent'] || '0'));
          
          // Só inclui campanhas que tiveram gasto ontem
          if (amountSpent > 0) {
            if (!campaignsMap.has(campaignName)) {
              campaignsMap.set(campaignName, {
                id: Math.random().toString(36).substr(2, 9),
                name: campaignName,
                platform: 'facebook', // Meta Ads é Facebook/Instagram
                status: 'ativa', // Todas as campanhas com gasto são consideradas ativas
                budget: 0,
                spent: 0,
                impressions: 0,
                clicks: 0,
                conversions: 0,
                cpc: 0,
                cpm: 0,
                ctr: 0,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });
            }

            const campaign = campaignsMap.get(campaignName);
            campaign.spent += amountSpent;
            campaign.impressions += parseInt(String(row['Impressions'] || '0'));
            campaign.clicks += parseInt(String(row['Clicks (All)'] || '0'));
            campaign.conversions += parseInt(String(row['Messaging Conversations Started'] || '0'));
          }
        });

        // Calcular métricas para cada campanha
        const campaigns: Campaign[] = Array.from(campaignsMap.values()).map(campaign => ({
          ...campaign,
          cpc: campaign.clicks > 0 ? campaign.spent / campaign.clicks : 0,
          cpm: campaign.impressions > 0 ? (campaign.spent / campaign.impressions) * 1000 : 0,
          ctr: campaign.impressions > 0 ? (campaign.clicks / campaign.impressions) * 100 : 0,
        }));

        const totalSpent = campaigns.reduce((acc, camp) => acc + camp.spent, 0);
        const totalImpressions = campaigns.reduce((acc, camp) => acc + camp.impressions, 0);
        const totalClicks = campaigns.reduce((acc, camp) => acc + camp.clicks, 0);
        const totalConversions = campaigns.reduce((acc, camp) => acc + camp.conversions, 0);

        setData({
          campaigns,
          loading: false,
          totalSpent,
          totalImpressions,
          totalClicks,
          totalConversions,
          avgCPC: totalClicks > 0 ? totalSpent / totalClicks : 0,
          avgCPM: totalImpressions > 0 ? (totalSpent / totalImpressions) * 1000 : 0,
          avgCTR: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
        });
      } catch (error) {
        console.error('Erro ao buscar dados das campanhas:', error);
        setData(prev => ({ ...prev, loading: false }));
      }
    };

    fetchCampaigns();
  }, []);

  return data;
}