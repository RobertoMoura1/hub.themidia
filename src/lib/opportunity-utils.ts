import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { sanitizeStage, type StageName } from "./stages";

export async function updateOpportunityStage(id: string, stage: string) {
  try {
    console.log("Updating opportunity stage", { id, stage });
    
    // Sanitize the stage value
    const sanitizedStage = sanitizeStage(stage);
    
    // First get the current stage to save in history
    const { data: currentOpp, error: fetchError } = await supabase
      .from("opportunities")
      .select("stage")
      .eq("id", id)
      .single();

    if (fetchError) {
      console.error("[CRM] fetch current stage error:", fetchError);
      toast({
        title: "Erro",
        description: `Falha ao buscar etapa atual: ${fetchError.message}`,
        variant: "destructive",
      });
      return { ok: false, error: fetchError };
    }

    const previousStage = currentOpp?.stage;

    // Only update if stage is actually changing
    if (previousStage === sanitizedStage) {
      console.log("[CRM] stage unchanged, skipping update");
      return { ok: true, data: null };
    }

    // Update the opportunity stage
    const { data, error } = await supabase
      .from("opportunities")
      .update({ stage: sanitizedStage })
      .eq("id", id)
      .select("id")
      .single();

    if (error) {
      console.error("[CRM] update stage error:", error);
      toast({
        title: "Erro",
        description: `Falha ao atualizar etapa: ${error.message}`,
        variant: "destructive",
      });
      return { ok: false, error };
    }

    // Save stage history
    const { error: historyError } = await supabase
      .from("opportunity_stage_history")
      .insert({
        opportunity_id: id,
        previous_stage: previousStage,
        new_stage: sanitizedStage,
        changed_by: (await supabase.auth.getUser()).data.user?.id,
        notes: `Etapa alterada de ${previousStage} para ${sanitizedStage}`
      });

    if (historyError) {
      console.error("[CRM] save history error:", historyError);
      // Don't fail the main operation if history save fails
    }

    console.log("[CRM] stage updated successfully:", data);
    toast({ 
      title: "Sucesso", 
      description: "Etapa atualizada com sucesso."
    });
    return { ok: true, data };
    
  } catch (e: any) {
    console.error("[CRM] update stage exception:", e);
    toast({
      title: "Erro",
      description: `Exceção ao atualizar etapa: ${e?.message ?? e}`,
      variant: "destructive",
    });
    return { ok: false, error: e };
  }
}

export function getStageValue(stageKey: string): string {
  return stageKey || "Novo";
}