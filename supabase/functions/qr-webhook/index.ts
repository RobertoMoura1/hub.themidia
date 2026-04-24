import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface QRWebhookPayload {
  url_imagem?: string;
  action?: string;
  timestamp?: string;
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

    const payload = await req.json() as QRWebhookPayload;
    
    console.log('Received QR webhook:', payload);

    // Store QR code URL temporarily for the application to use
    if (payload.url_imagem) {
      // You can store this in a table or use real-time subscriptions
      // For now, we'll just log and broadcast via a channel
      
      const channel = supabase.channel('qr-updates')
      await channel.send({
        type: 'broadcast',
        event: 'qr-code-generated',
        payload: {
          url_imagem: payload.url_imagem,
          timestamp: new Date().toISOString()
        }
      })

      console.log('QR Code URL broadcasted:', payload.url_imagem);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'QR webhook received successfully'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('QR webhook error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})