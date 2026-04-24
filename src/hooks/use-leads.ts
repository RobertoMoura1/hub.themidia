import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  source: string;
  status: string;
  tags?: string[];
  notes?: string;
  assigned_to?: string;
  last_contact_date?: string;
  user_id: string;
  email_id: string | null;
  created_at: string;
  updated_at: string;
}

// Bypass TypeScript types by accessing the underlying client
const supabaseClient = (supabase as any).rest;

export const useLeads = () => {
  return useQuery({
    queryKey: ["leads"],
    queryFn: async (): Promise<Lead[]> => {
      try {
        const response = await fetch(`${(supabase as any).supabaseUrl}/rest/v1/leads?order=created_at.desc`, {
          headers: {
            'apikey': (supabase as any).supabaseKey,
            'Authorization': `Bearer ${(supabase as any).supabaseKey}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data || [];
      } catch (error) {
        console.error('Error fetching leads:', error);
        return [];
      }
    },
  });
};

export const useCreateLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (leadData: {
      name: string;
      phone: string;
      email?: string;
      company?: string;
      source?: string;
      notes?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Use Supabase client directly and rely on database deduplication
      const insertData = {
        name: leadData.name,
        phone: leadData.phone,
        email: leadData.email || null,
        company: leadData.company || null,
        source: leadData.source || 'manual',
        status: 'novo',
        notes: leadData.notes || null,
        user_id: user.id
      };

      const { data, error } = await supabase
        .from('leads')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        // Check if it's a unique constraint violation (duplicate)
        if (error.code === '23505') {
          // Lead already exists, update instead
          const normalizedPhone = leadData.phone.replace(/@s\.whatsapp\.net|[^0-9]/g, '');
          const { data: existingLead, error: fetchError } = await supabase
            .from('leads')
            .select('*')
            .eq('normalized_phone', normalizedPhone)
            .single();

          if (fetchError || !existingLead) {
            throw new Error("Lead já existe mas não foi possível encontrá-lo para atualização");
          }

          const updateData = {
            name: leadData.name || existingLead.name,
            email: leadData.email || existingLead.email,
            company: leadData.company || existingLead.company,
            source: leadData.source || existingLead.source,
            notes: leadData.notes ? `${existingLead.notes || ''}\n${leadData.notes}`.trim() : existingLead.notes,
            updated_at: new Date().toISOString()
          };

          const { data: updatedLead, error: updateError } = await supabase
            .from('leads')
            .update(updateData)
            .eq('id', existingLead.id)
            .select()
            .single();

          if (updateError) {
            throw new Error(`Erro ao atualizar lead: ${updateError.message}`);
          }

          return { ...updatedLead, isUpdate: true };
        } else {
          throw new Error(`Erro ao criar lead: ${error.message}`);
        }
      }

      return { ...data, isUpdate: false };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      if (result.isUpdate) {
        toast.success("Lead atualizado no CRM com sucesso!");
      } else {
        toast.success("Lead adicionado ao CRM com sucesso!");
      }
    },
    onError: (error) => {
      console.error("Error creating lead:", error);
      toast.error("Erro ao adicionar lead ao CRM");
    },
  });
};

export const useUpdateLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Lead> & { id: string }) => {
      const response = await fetch(`${(supabase as any).supabaseUrl}/rest/v1/leads?id=eq.${id}`, {
        method: 'PATCH',
        headers: {
          'apikey': (supabase as any).supabaseKey,
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({ ...updates, updated_at: new Date().toISOString() })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${error}`);
      }

      const data = await response.json();
      return data[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      toast.success("Lead atualizado com sucesso!");
    },
    onError: (error) => {
      console.error("Error updating lead:", error);
      toast.error("Erro ao atualizar lead");
    },
  });
};
