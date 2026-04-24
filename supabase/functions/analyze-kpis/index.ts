import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Kpis = {
  faturamento: number;
  compras: number;
  ticketMedio: number;
  investimento: number;
  conversas: number;
  impressions: number;
  clicks: number;
  cpc: number;
  cpm: number;
  costPerMessage: number;
  roas: number;
  taxaConversao: number;
  conversaoMsgVenda: number;
  vendas: number;
  custoVenda: number;
};

type InsightCard = {
  title: string;
  message: string;
};

type Insights = {
  attention: InsightCard;
  opportunities: InsightCard;
  positive: InsightCard;
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const safeParseJsonFromText = (text: string): unknown => {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Try to recover JSON if model wrapped it with extra text.
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      const slice = trimmed.slice(start, end + 1);
      return JSON.parse(slice);
    }
    throw new Error("Invalid JSON returned by model");
  }
};

const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

const normalizeInsights = (raw: any): Insights | null => {
  const attention = raw?.attention;
  const opportunities = raw?.opportunities;
  const positive = raw?.positive;

  if (
    !attention || !opportunities || !positive ||
    !isNonEmptyString(attention?.message) ||
    !isNonEmptyString(opportunities?.message) ||
    !isNonEmptyString(positive?.message)
  ) {
    return null;
  }

  return {
    attention: {
      title: isNonEmptyString(attention?.title) ? attention.title : "Pontos de atenção",
      message: attention.message.trim(),
    },
    opportunities: {
      title: isNonEmptyString(opportunities?.title) ? opportunities.title : "Oportunidades",
      message: opportunities.message.trim(),
    },
    positive: {
      title: isNonEmptyString(positive?.title) ? positive.title : "Destaque positivo",
      message: positive.message.trim(),
    },
  };
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  const model = Deno.env.get("OPENROUTER_MODEL") || "nvidia/nemotron-3-super-120b-a12b:free";

  if (!apiKey) {
    return jsonResponse({ error: "Missing OPENROUTER_API_KEY" }, 500);
  }

  try {
    const body = await req.json();
    const kpis: Kpis | undefined = body?.kpis;
    const period = body?.period;

    if (!kpis || typeof kpis !== "object") {
      return jsonResponse({ error: "Missing kpis" }, 400);
    }

    const system = [
      "Você é um analista de performance de marketing e vendas.",
      "Gere insights curtos e objetivos em PT-BR com base EXCLUSIVAMENTE nos KPIs fornecidos.",
      "Não invente números; cite métricas apenas se estiverem no input.",
      'Responda SOMENTE com JSON válido (sem markdown) no formato:',
      '{"attention":{"title":"...","message":"..."},"opportunities":{"title":"...","message":"..."},"positive":{"title":"...","message":"..."}}',
      "Cada message deve ter no máximo 240 caracteres.",
    ].join("\n");

    const user = [
      "KPIs (valores numéricos):",
      JSON.stringify(kpis),
      period ? `Período: ${JSON.stringify(period)}` : "",
    ].filter(Boolean).join("\n");

    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Title": "sales-pulse-chat",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.3,
        max_tokens: 220,
      }),
    });

    if (!r.ok) {
      const t = await r.text();
      return jsonResponse({ error: "OpenRouter error", details: t }, 502);
    }

    const json = await r.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!isNonEmptyString(content)) {
      return jsonResponse({ error: "Empty model response" }, 502);
    }

    const parsed = safeParseJsonFromText(content);
    const insights = normalizeInsights(parsed);
    if (!insights) {
      return jsonResponse({ error: "Invalid insights shape", raw: content }, 502);
    }

    return jsonResponse({ insights }, 200);
  } catch (error) {
    return jsonResponse({ error: "Failed to analyze kpis", details: error?.message ?? String(error) }, 500);
  }
});

