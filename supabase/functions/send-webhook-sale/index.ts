import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: saleData, userId } = await req.json();
    
    console.log('Received sale data:', saleData);
    console.log('User ID:', userId);

    // First get the cliente record for this user
    const { data: cliente, error: clienteError } = await supabase
      .from('clientes')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (clienteError || !cliente) {
      console.error('Cliente not found for user:', userId);
      return new Response(
        JSON.stringify({ error: 'Cliente não encontrado' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get webhook URL from client settings
    const { data: settings, error: settingsError } = await supabase
      .from('cliente_settings')
      .select('webhook_vendas')
      .eq('cliente_id', cliente.id)
      .single();

    if (settingsError || !settings?.webhook_vendas) {
      console.error('No webhook configured for user:', userId);
      return new Response(
        JSON.stringify({ error: 'Webhook não configurado' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Prepare webhook payload
    const webhookPayload = {
      data: saleData.date,
      quantidade: saleData.quantity,
      valor_total: saleData.total_value,
      ticket_medio: saleData.quantity > 0 ? saleData.total_value / saleData.quantity : 0,
      timestamp: new Date().toISOString()
    };

    console.log('Sending to webhook:', settings.webhook_vendas);
    console.log('Payload:', webhookPayload);

    // Send to webhook
    const webhookResponse = await fetch(settings.webhook_vendas, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookPayload),
    });

    const webhookResult = await webhookResponse.text();
    
    if (!webhookResponse.ok) {
      console.error('Webhook error:', webhookResponse.status, webhookResult);
      return new Response(
        JSON.stringify({ 
          error: 'Erro ao enviar para webhook',
          details: webhookResult 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Webhook success:', webhookResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        webhookResponse: webhookResult 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in send-webhook-sale function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});