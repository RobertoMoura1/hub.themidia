import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { updateOpportunityStage } from "@/lib/opportunity-utils";
import { STAGE_MAPPING, sanitizeStage, type StageName } from "@/lib/stages";

export interface Opportunity {
  id: string;
  title: string;
  company: string | null;
  contact: string | null;
  whatsapp?: number | null;
  amount: number;
  probability: number | null;
  stage: string;
  expected_date: string | null;
  source: string | null;
  quality_feedback: string | null;
  user_id: string;
  org_id: string | null;
  lead_id: string | null;
  owner_id: string | null;
  email_id: string | null;
  created_at: string;
  updated_at: string;
  notes: string | null;
}

export function useOpportunities() {
  const [opportunities, setOpportunities] = useState<Record<string, Opportunity[]>>({
    novo: [],
    qualificado: [],
    proposta: [],
    negociacao: [],
    ganho: [],
    perdido: [],
    fechado: []
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchOpportunities = async () => {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group opportunities by stage
const groupedOpportunities = {
        novo: [],
        qualificado: [],
        proposta: [],
        negociacao: [],
        ganho: [],
        perdido: [],
        fechado: []
      };

      console.log('Oportunidades carregadas:', data?.length);
      console.log('Oportunidades sem stage:', data?.filter(opp => !opp.stage || opp.stage === null));

      data?.forEach((opp) => {
        // Normalizar stage para lowercase e fallback para 'Novo'
        const stageKey = (opp.stage?.toLowerCase() || 'novo').replace('ç', 'c').replace('ã', 'a') as keyof typeof groupedOpportunities;
        
        if (groupedOpportunities[stageKey]) {
          groupedOpportunities[stageKey].push(opp);
        } else {
          console.warn(`Stage '${opp.stage}' não encontrado, colocando em 'novo'`);
          groupedOpportunities.novo.push(opp);
        }
      });

      setOpportunities(groupedOpportunities);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      toast({
        title: "Erro ao carregar oportunidades",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateOpportunityStageHook = async (opportunityId: string, newStage: string) => {
    try {
      const { ok } = await updateOpportunityStage(opportunityId, newStage);
      
    if (ok) {
        // If moved to 'Qualificado', trigger webhook
        try {
          const normalized = sanitizeStage(newStage);
          if (normalized === "Qualificado") {
            await supabase.functions.invoke("send-qualificado-webhook", {
              body: { opportunityId },
            });
          }
        } catch (e) {
          console.error("Falha ao chamar webhook de qualificado:", e);
        }
        // Update local state optimistically
        const newOpportunities = { ...opportunities };
        let movedOpportunity: Opportunity | null = null;

        // Find and remove from current stage
        Object.keys(newOpportunities).forEach(stage => {
          const index = newOpportunities[stage].findIndex(opp => opp.id === opportunityId);
          if (index !== -1) {
            movedOpportunity = newOpportunities[stage].splice(index, 1)[0];
          }
        });

        // Add to new stage
        if (movedOpportunity) {
          movedOpportunity.stage = sanitizeStage(newStage);
          const stageKey = newStage.toLowerCase().replace('ç', 'c').replace('ã', 'a');
          if (newOpportunities[stageKey]) {
            newOpportunities[stageKey].push(movedOpportunity);
          } else {
            newOpportunities.novo.push(movedOpportunity);
          }
          setOpportunities(newOpportunities);
          
          toast({
            title: "Stage atualizado",
            description: `Oportunidade movida para ${sanitizeStage(newStage)}`,
          });
        }
      }
    } catch (error) {
      console.error('Error updating opportunity stage:', error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar stage da oportunidade",
        variant: "destructive",
      });
      
      // Refresh data to ensure consistency
      fetchOpportunities();
    }
  };

  const createOpportunity = async (data: Partial<Opportunity>) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      
      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      // Get user's organization (assume first org for now)
      const { data: orgMember } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.user.id)
        .limit(1)
        .single();

      const { data: newOpportunity, error } = await supabase
        .from('opportunities')
        .insert({
          title: data.title || 'Nova Oportunidade',
          company: data.company,
          contact: data.contact,
          whatsapp: data.whatsapp,
          amount: data.amount || 0,
          probability: data.probability,
          expected_date: data.expected_date && data.expected_date !== '' ? data.expected_date : null,
          source: data.source,
          notes: data.notes,
          user_id: user.user.id,
          email_id: user.user.email,
          org_id: orgMember?.org_id || null,
          lead_id: data.lead_id,
          stage: sanitizeStage(data.stage) || 'Novo'
        })
        .select()
        .single();

      if (error) throw error;

      // Add to local state - ensure type safety
      setOpportunities(prev => ({
        ...prev,
        novo: [newOpportunity as unknown as Opportunity, ...prev.novo]
      }));

      toast({
        title: "Oportunidade criada",
        description: "Nova oportunidade adicionada com sucesso.",
      });

      return newOpportunity;
    } catch (error) {
      console.error('Error creating opportunity:', error);
      toast({
        title: "Erro ao criar oportunidade",
        description: "Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    }
  };

  const updateOpportunity = async (opportunityId: string, data: Partial<Opportunity>) => {
    try {
      const { data: updatedOpportunity, error } = await supabase
        .from('opportunities')
        .update({
          title: data.title,
          company: data.company,
          contact: data.contact,
          amount: data.amount != null ? Number(data.amount) : undefined,
          probability: data.probability != null ? Number(data.probability) : undefined,
          expected_date: data.expected_date && data.expected_date !== '' ? data.expected_date : null,
          source: data.source,
          notes: data.notes,
          stage: data.stage ? sanitizeStage(data.stage) : undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', opportunityId)
        .select()
        .single();

      if (error) throw error;

      // Update local state
      setOpportunities(prev => {
        const newOpportunities = { ...prev };
        
        // Find and update the opportunity in the current stage
        Object.keys(newOpportunities).forEach(stage => {
          const opportunityIndex = newOpportunities[stage].findIndex(opp => opp.id === opportunityId);
          if (opportunityIndex !== -1) {
            newOpportunities[stage][opportunityIndex] = updatedOpportunity as unknown as Opportunity;
          }
        });

        return newOpportunities;
      });

      toast({
        title: "Oportunidade atualizada",
        description: "Dados da oportunidade foram atualizados com sucesso.",
      });
    } catch (error) {
      console.error('Error updating opportunity:', error);
      toast({
        title: "Erro ao atualizar oportunidade",
        description: "Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchOpportunities();
    
    // Set up real-time subscription for opportunities
    const channel = supabase
      .channel('opportunities-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'opportunities'
        },
        () => {
          // Refetch data when opportunities change
          fetchOpportunities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    opportunities,
    loading,
    updateOpportunityStage: updateOpportunityStageHook,
    createOpportunity,
    updateOpportunity,
    refetch: fetchOpportunities
  };
}