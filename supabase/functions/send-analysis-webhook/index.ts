import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ConversationMessage {
  sender: string;
  message: string;
  timestamp: string;
  direction: 'inbound' | 'outbound';
}

interface ConversationPayload {
  lead_name: string;
  lead_number: string;
  current_stage: string;
  platform: string;
  messages: ConversationMessage[];
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, analysis, conversation, webhookUrl } = await req.json() as {
      userId?: string;
      analysis: string;
      conversation: ConversationPayload;
      webhookUrl?: string;
    };

    if (!conversation) {
      return new Response(
        JSON.stringify({ error: 'Missing conversation payload' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Resolve webhook URL
    let targetWebhook = webhookUrl;

    if (!targetWebhook && userId) {
      // Find cliente for user
      const { data: cliente, error: clienteError } = await supabase
        .from('clientes')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!clienteError && cliente) {
        // Try to read specific webhook for conversation analysis first
        const { data: settings, error: settingsError } = await supabase
          .from('cliente_settings')
          .select('webhook_analise_conversa, webhook_vendas')
          .eq('cliente_id', cliente.id)
          .single();

        if (!settingsError && settings) {
          targetWebhook = settings.webhook_analise_conversa || settings.webhook_vendas || undefined;
        }
      }
    }

    if (!targetWebhook) {
      return new Response(
        JSON.stringify({ error: 'Webhook URL not configured' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build concise payload
    const totalMessages = conversation.messages?.length || 0;
    const inbound = conversation.messages?.filter(m => m.direction === 'inbound').length || 0;
    const outbound = conversation.messages?.filter(m => m.direction === 'outbound').length || 0;

    const payload = {
      tipo: 'analise_conversa',
      lead_name: conversation.lead_name,
      lead_number: conversation.lead_number,
      platform: conversation.platform,
      current_stage: conversation.current_stage,
      stats: {
        total_messages: totalMessages,
        inbound_messages: inbound,
        outbound_messages: outbound,
      },
      analysis,
      // Limit messages to avoid huge payloads
      messages: conversation.messages?.slice(-50) || [],
      analyzed_at: new Date().toISOString(),
    };

    console.log('Sending conversation analysis to webhook:', targetWebhook);

    const resp = await fetch(targetWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const text = await resp.text();

    if (!resp.ok) {
      console.error('Webhook responded with error:', resp.status, text);
      return new Response(
        JSON.stringify({ error: 'Webhook error', status: resp.status, body: text }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, response: text }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    console.error('Error in send-analysis-webhook:', e);
    return new Response(
      JSON.stringify({ error: 'Internal error', details: e?.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});