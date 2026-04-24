import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ClientSettings {
  cliente_id?: string;
  webhook_vendas?: string;
  whatsapp_webhook?: string;
  valor_contrato?: number;
  data_vencimento?: string;
  data_vencimento_2?: string;
  nome_empresa?: string;
  inbox_ativo?: boolean;
  fb_access_token?: string;
  fb_ad_account_id?: string;
  fb_sync_active?: boolean;
}

export function useClientSettings() {
  const [settings, setSettings] = useState<ClientSettings>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSettings = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();

      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      // First try to get settings by user's cliente record
      const { data: cliente } = await supabase
        .from('clientes')
        .select('id')
        .eq('user_id', user.user.id)
        .single();

      if (cliente) {
        const { data, error } = await supabase
          .from('cliente_settings')
          .select('*')
          .eq('cliente_id', cliente.id)
          .single();

        if (error && error.code !== 'PGRST116') throw error;

        if (data) {
          setSettings(data);
        } else {
          // Create default settings if none exist
          const { data: newSettings, error: createError } = await supabase
            .from('cliente_settings')
            .insert({
              cliente_id: cliente.id,
              webhook_vendas: 'https://automacao2.themidiamarketing.com.br/webhook/',
              inbox_ativo: true
            })
            .select()
            .single();

          if (createError) throw createError;
          setSettings(newSettings);
        }
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast({
        title: "Erro ao carregar configurações",
        description: "Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (updates: Partial<ClientSettings>) => {
    try {
      const { data: user } = await supabase.auth.getUser();

      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      // Try to get existing cliente record
      let { data: cliente } = await supabase
        .from('clientes')
        .select('id')
        .eq('user_id', user.user.id)
        .maybeSingle();

      // If no cliente record exists, create one
      if (!cliente) {
        const { data: newCliente, error: createClienteError } = await supabase
          .from('clientes')
          .insert({
            user_id: user.user.id,
            email: user.user.email || '',
            responsavel: user.user.email?.split('@')[0] || 'Usuário',
            nome_empresa: 'Empresa',
            tipo_negocio: 'Não especificado',
            aprovado: user.user.email === 'themidiamkt@gmail.com'
          })
          .select()
          .single();

        if (createClienteError) {
          console.error('Error creating cliente:', createClienteError);
          throw new Error('Erro ao criar registro de cliente');
        }

        cliente = newCliente;
      }

      const { data, error } = await supabase
        .from('cliente_settings')
        .upsert({
          cliente_id: cliente.id,
          ...updates
        })
        .select()
        .single();

      if (error) throw error;

      setSettings(data);

      toast({
        title: "Configurações salvas",
        description: "Suas configurações foram atualizadas com sucesso.",
      });

      return data;
    } catch (error) {
      console.error('Error updating settings:', error);
      toast({
        title: "Erro ao salvar configurações",
        description: "Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return {
    settings,
    loading,
    updateSettings,
    refetch: fetchSettings
  };
}
