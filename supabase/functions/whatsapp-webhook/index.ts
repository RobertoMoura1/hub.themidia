import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WhatsAppMessage {
  client_number: string;
  lead_number: string;
  direction: 'inbound' | 'outbound';
  body: string;
  user_id?: string;
  [key: string]: any;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      'https://jwzavxedkvpongriwbad.supabase.co',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3emF2eGVka3Zwb25ncml3YmFkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NjMzMDM0NiwiZXhwIjoyMDcxOTA2MzQ2fQ.ILGi1RvLfWPX6XSJwN5iRG7O69G1vEYW4EKfDnpHLgU'
    )

    const requestData = await req.json() as WhatsAppMessage;
    
    console.log('Received WhatsApp webhook:', requestData);

    // Extract required fields
    const {
      client_number,
      lead_number,
      direction,
      body,
      user_id,
      ...additionalData
    } = requestData;

    // Validate required fields
    if (!client_number || !lead_number || !direction || !body) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: client_number, lead_number, direction, body' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Since only one user, we can use null for user_id
    const finalUserId = null;

    // Insert message into database
    const { data, error } = await supabase
      .from('inbox_messages')
      .insert({
        user_id: finalUserId,
        client_number,
        lead_number,
        direction,
        body,
        message_data: additionalData,
        read_status: false
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to save message' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('Message saved successfully:', data);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'WhatsApp message received and saved',
        id: data.id
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})