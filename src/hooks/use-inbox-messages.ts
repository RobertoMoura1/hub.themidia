import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface InboxMessage {
  id: string;
  client_number: string;
  lead_number: string;
  lead_name?: string;
  direction: 'inbound' | 'outbound';
  message: string;
  read_status: boolean;
  is_new: boolean;
  stage: string;
  created_at: string;
  updated_at: string;
}

export const useInboxMessages = () => {
  return useQuery({
    queryKey: ["inbox-messages"],
    queryFn: async (): Promise<InboxMessage[]> => {
      const { data, error } = await supabase
        .from("inbox_messages")
        .select("id, client_number, lead_number, lead_name, direction, message, read_status, is_new, stage, created_at, updated_at")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      // Transform data to match our interface (map 'body' to 'message')
      const transformedData = (data || []).map(item => ({
        id: item.id,
        client_number: item.client_number,
        lead_number: item.lead_number,
        lead_name: item.lead_name, // Use the lead_name field from DB
        direction: item.direction as 'inbound' | 'outbound',
        message: (item as any).message || '', // Use the message field from DB
        read_status: item.read_status,
        is_new: item.is_new,
        stage: item.stage || 'Novo',
        created_at: item.created_at,
        updated_at: item.updated_at
      })) as InboxMessage[];

      return transformedData;
    },
  });
};

export const useMarkAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const { data, error } = await supabase
        .from("inbox_messages")
        .update({ read_status: true })
        .eq("id", messageId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inbox-messages"] });
    },
  });
};

export const useMarkAsProcessed = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const { data, error } = await supabase
        .from("inbox_messages")
        .update({ is_new: false })
        .eq("id", messageId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inbox-messages"] });
    },
    onError: (error) => {
      console.error("Error marking message as processed:", error);
    },
  });
};

export const useUpdateMessageStage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ leadNumber, stage }: { leadNumber: string; stage: string }) => {
      const { data, error } = await supabase
        .from("inbox_messages")
        .update({ stage })
        .eq("lead_number", leadNumber)
        .select();

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inbox-messages"] });
    },
    onError: (error) => {
      console.error("Error updating message stage:", error);
      toast.error("Erro ao atualizar estágio");
    },
  });
};

export const useDeleteMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from("inbox_messages")
        .delete()
        .eq("id", messageId);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inbox-messages"] });
      toast.success("Mensagem excluída com sucesso");
    },
    onError: (error) => {
      console.error("Error deleting message:", error);
      toast.error("Erro ao excluir mensagem");
    },
  });
};
