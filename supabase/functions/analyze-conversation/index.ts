import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface Message {
  sender: string;
  message: string;
  timestamp: string;
  direction: 'inbound' | 'outbound';
}

interface ConversationData {
  lead_name: string;
  lead_number: string;
  messages: Message[];
  current_stage: string;
  platform: string;
}

const analyzeConversation = (data: ConversationData): string => {
  const { lead_name, messages, current_stage, platform } = data;
  
  // Estatísticas básicas
  const totalMessages = messages.length;
  const inboundMessages = messages.filter(m => m.direction === 'inbound').length;
  const outboundMessages = messages.filter(m => m.direction === 'outbound').length;
  
  // Análise do comportamento
  const lastMessage = messages[messages.length - 1];
  const responseTime = messages.length > 1 ? "Boa responsividade" : "Primeira interação";
  
  // Identificar padrões na conversa
  const conversationText = messages.map(m => m.message.toLowerCase()).join(' ');
  
  // Palavras-chave para identificar intenção
  const buyingSignals = ['preço', 'valor', 'custo', 'quanto', 'orçamento', 'comprar', 'contratar', 'quero'];
  const objections = ['caro', 'muito', 'não posso', 'sem condições', 'pensando', 'depois'];
  const interests = ['interessado', 'gostei', 'legal', 'show', 'perfeito', 'como funciona', 'mais informações'];
  
  const hasBuyingSignals = buyingSignals.some(signal => conversationText.includes(signal));
  const hasObjections = objections.some(objection => conversationText.includes(objection));
  const hasInterests = interests.some(interest => conversationText.includes(interest));
  
  // Recomendações baseadas na análise
  let recommendations = [];
  let score = 0;
  
  if (hasBuyingSignals) {
    recommendations.push("🎯 Cliente demonstra sinais de compra - apresente proposta!");
    score += 30;
  }
  
  if (hasInterests) {
    recommendations.push("✅ Cliente demonstra interesse - continue nutrindo o relacionamento");
    score += 20;
  }
  
  if (hasObjections) {
    recommendations.push("⚠️ Cliente apresentou objeções - trabalhe as dores e benefícios");
    score -= 10;
  }
  
  if (inboundMessages > outboundMessages) {
    recommendations.push("📈 Cliente engajado - está fazendo mais perguntas que você");
    score += 15;
  }
  
  if (lastMessage.direction === 'inbound') {
    recommendations.push("⏰ Cliente esperando resposta - responda rapidamente!");
    score += 10;
  }
  
  // Score final
  score = Math.max(0, Math.min(100, score + 30)); // Base de 30 pontos
  
  let qualification = "Baixo";
  if (score >= 70) qualification = "Alto";
  else if (score >= 50) qualification = "Médio";
  
  // Próximos passos sugeridos
  const nextSteps = [];
  if (current_stage === "Novo" && hasBuyingSignals) {
    nextSteps.push("Mover para 'Qualificado' e enviar proposta personalizada");
  } else if (current_stage === "Novo") {
    nextSteps.push("Qualificar necessidades e orçamento do cliente");
  } else if (current_stage === "Qualificado" && hasBuyingSignals) {
    nextSteps.push("Enviar proposta comercial detalhada");
  }
  
  if (lastMessage.direction === 'inbound') {
    nextSteps.push("Responder a mensagem pendente do cliente");
  }
  
  return `📊 ANÁLISE DA CONVERSA - ${lead_name}

🔍 RESUMO GERAL:
• Total de mensagens: ${totalMessages}
• Mensagens do cliente: ${inboundMessages}
• Suas mensagens: ${outboundMessages}
• Plataforma: ${platform}
• Status atual: ${current_stage}

📈 SCORE DE QUALIFICAÇÃO: ${score}/100 (${qualification})

${recommendations.length > 0 ? `
🎯 INSIGHTS IDENTIFICADOS:
${recommendations.map(r => `• ${r}`).join('\n')}
` : ''}

${nextSteps.length > 0 ? `
🚀 PRÓXIMOS PASSOS RECOMENDADOS:
${nextSteps.map(s => `• ${s}`).join('\n')}
` : ''}

⏰ Última interação: ${lastMessage.timestamp}
👤 Última mensagem de: ${lastMessage.direction === 'inbound' ? lead_name : 'Você'}

💡 DICA: ${qualification === 'Alto' ? 'Cliente qualificado! Concentre esforços neste lead.' : qualification === 'Médio' ? 'Continue nutrindo - potencial interessante.' : 'Trabalhe mais a qualificação antes de investir tempo.'}`
}

serve(async (req) => {
  console.log('🔍 Edge function analyze-conversation called:', req.method);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✅ Handling CORS preflight request');
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      console.log('❌ Invalid method:', req.method);
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('📥 Parsing request data...');
    const data: ConversationData = await req.json()
    console.log('📊 Received conversation data:', JSON.stringify(data, null, 2));
    
    if (!data.messages || !Array.isArray(data.messages)) {
      console.log('❌ Invalid conversation data - missing or invalid messages');
      return new Response(
        JSON.stringify({ error: 'Invalid conversation data' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    console.log('🧠 Starting conversation analysis...');
    const analysis = analyzeConversation(data)
    console.log('✅ Analysis completed successfully');

    return new Response(
      JSON.stringify({ analysis }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('❌ Error analyzing conversation:', error)
    
    return new Response(
      JSON.stringify({ error: 'Failed to analyze conversation', details: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})