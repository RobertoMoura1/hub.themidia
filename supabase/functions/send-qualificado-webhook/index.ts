import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚀 === Webhook send-qualificado-webhook iniciado ===');
    const { opportunityId } = await req.json();
    console.log('📋 OpportunityId recebido:', opportunityId);

    if (!opportunityId) {
      return new Response(
        JSON.stringify({ error: "Missing opportunityId" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing Supabase env vars");
      return new Response(
        JSON.stringify({ error: "Server misconfiguration" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch opportunity details
    const { data: opportunity, error: oppError } = await supabase
      .from("opportunities")
      .select(
        "id, title, stage, contact, amount, source, notes, lead_id, org_id, user_id, created_at, updated_at"
      )
      .eq("id", opportunityId)
      .single();

    if (oppError || !opportunity) {
      console.error("❌ Opportunity not found", oppError);
      return new Response(
        JSON.stringify({ error: "Opportunity not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log('✅ Opportunity encontrada:', JSON.stringify(opportunity, null, 2));

    // Optionally fetch lead details
    let lead: any = null;
    if (opportunity.lead_id) {
      const { data: leadData } = await supabase
        .from("leads")
        .select("id, name, phone, lead_number, lead_name, email, company")
        .eq("id", opportunity.lead_id)
        .single();
      lead = leadData || null;
    }

    // Get the client's webhook settings using user_id
    console.log('Looking for client with user_id:', opportunity.user_id);
    
    const { data: cliente } = await supabase
      .from("clientes")
      .select("id")
      .eq("user_id", opportunity.user_id)
      .single();

    console.log('Found cliente:', cliente);

    let webhookUrl = "https://automacao2.themidiamarketing.com.br/webhook/qualificado-audrei"; // default fallback
    
    if (cliente) {
      const { data: clientSettings } = await supabase
        .from("cliente_settings")
        .select("webhook_vendas")
        .eq("cliente_id", cliente.id)
        .single();
        
      console.log('Client settings:', clientSettings);
      
      if (clientSettings?.webhook_vendas) {
        webhookUrl = clientSettings.webhook_vendas;
      }
    }
    
    console.log('🌐 Using webhook URL:', webhookUrl);

    const payload = {
      type: "opportunity_qualificado",
      triggered_at: new Date().toISOString(),
      opportunity: {
        id: opportunity.id,
        title: opportunity.title,
        stage: opportunity.stage,
        contact: opportunity.contact,
        amount: opportunity.amount,
        source: opportunity.source,
        notes: opportunity.notes,
        lead_id: opportunity.lead_id,
        org_id: opportunity.org_id,
        user_id: opportunity.user_id,
        created_at: opportunity.created_at,
        updated_at: opportunity.updated_at,
      },
      lead,
    };

    console.log('📦 Payload preparado:', JSON.stringify(payload, null, 2));

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await res.text().catch(() => "");

    console.log('📡 Resposta do webhook externo - Status:', res.status);
    console.log('📄 Resposta do webhook externo - Body:', text);

    if (!res.ok) {
      console.error("❌ Webhook responded with error:", res.status, text);
      return new Response(
        JSON.stringify({ success: false, status: res.status, response: text }),
        { status: 502, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, status: res.status, response: text }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (err) {
    console.error("send-qualificado-webhook error:", err);
    return new Response(
      JSON.stringify({ error: "Unexpected error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});