import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
        const supabase = createClient(supabaseUrl, supabaseKey);

        const { cliente_id, date_start, date_end } = await req.json();

        if (!cliente_id) {
            throw new Error('Missing cliente_id');
        }

        // 1. Get client credentials and Master Token
        const masterToken = Deno.env.get('FB_MASTER_TOKEN');

        const { data: settings, error: settingsError } = await supabase
            .from('cliente_settings')
            .select('fb_access_token, fb_ad_account_id')
            .eq('cliente_id', cliente_id)
            .single();

        if (settingsError || !settings?.fb_ad_account_id) {
            throw new Error('Ad Account ID not found for this client');
        }

        const accessToken = settings.fb_access_token || masterToken;

        if (!accessToken) {
            throw new Error('No Facebook Access Token found (Client or Master)');
        }

        const adAccountId = settings.fb_ad_account_id.startsWith('act_')
            ? settings.fb_ad_account_id
            : `act_${settings.fb_ad_account_id}`;

        // 2. Fetch data from Facebook Marketing API
        // Format dates: YYYY-MM-DD
        const start = date_start || new Date(Date.now() - 86400000).toISOString().split('T')[0]; // Yesterday
        const end = date_end || new Date().toISOString().split('T')[0]; // Today

        const fbUrl = `https://graph.facebook.com/v19.0/${adAccountId}/insights?` +
            new URLSearchParams({
                access_token: accessToken,
                time_range: JSON.stringify({ since: start, until: end }),
                level: 'account',
                fields: 'spend,impressions,clicks,inline_link_clicks,conversions',
                time_increment: '1' // Get daily breakdown
            });

        console.log(`Fetching FB Ads for ${adAccountId} from ${start} to ${end}`);
        const fbResponse = await fetch(fbUrl);
        const fbData = await fbResponse.json();

        if (!fbResponse.ok || fbData.error) {
            const msg = fbData.error?.message || `Facebook API returned status ${fbResponse.status}`;
            console.error('Facebook API Error:', fbData.error || fbResponse.status);
            throw new Error(`Facebook API Error: ${msg}`);
        }

        const insights = fbData.data || [];
        console.log(`Received ${insights.length} days of data`);

        // 3. Process and Upsert data into Supabase
        // We need to map FB fields to our schema
        const upsertData = insights.map((day: any) => {
            // Find Messaging Conversations Started specifically in conversions array
            const conversations = day.conversions?.find((c: any) =>
                c.action_type === 'onsite_conversion.messaging_conversation_started_7d' ||
                c.action_type === 'messaging_conversation_started_7d'
            )?.value || 0;

            return {
                cliente_id,
                "Day": day.date_start,
                "Amount Spent": day.spend || 0,
                "Impressions": day.impressions || 0,
                "Clicks (All)": day.clicks || 0,
                "Messaging Conversations Started": conversations,
                source: 'facebook_api'
            };
        });

        if (upsertData.length > 0) {
            // We use upsert with onConflict on (cliente_id, Day, source) 
            // but wait, we don't have a unique constraint on those yet.
            // For now, we'll just insert and let the dashboard handle duplicates if any, 
            // or we can delete existing rows for those days first.

            const { error: deleteError } = await supabase
                .from('dados_planilha_metaads')
                .delete()
                .eq('source', 'facebook_api')
                .eq('cliente_id', cliente_id)
                .gte('Day', start)
                .lte('Day', end);

            if (deleteError) console.error('Error deleting old data:', deleteError);

            const { error: insertError } = await supabase
                .from('dados_planilha_metaads')
                .insert(upsertData);

            if (insertError) throw insertError;
        }

        return new Response(
            JSON.stringify({
                success: true,
                days_synced: upsertData.length,
                period: { start, end }
            }),
            {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            }
        )

    } catch (error) {
        console.error('Facebook Sync Error:', error);
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            }
        )
    }
})
