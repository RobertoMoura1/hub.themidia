import { TrendingUp, TrendingDown } from "lucide-react";

interface FunnelStage {
  label: string;
  value: number;
  metric?: {
    label: string;
    value: string;
    trend: number;
  };
}

interface FunnelData {
  impressions: number;
  clicks: number;
  messages: number;
  sales: number;
  cpm: number;
  cpc: number;
  costPerMessage: number;
}

export function MarketingFunnel({ data }: { data: FunnelData }) {
  const formatCurrency = (value: number) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const formatPercentage = (value: number) => `${value.toFixed(2)}%`;

  // Taxas
  const ctr = data.impressions > 0 ? (data.clicks / data.impressions) * 100 : 0;
  const messageRate = data.clicks > 0 ? (data.messages / data.clicks) * 100 : 0;
  const conversionRate = data.messages > 0 ? (data.sales / data.messages) * 100 : 0;

  const stages: FunnelStage[] = [
    { label: "Impressões", value: data.impressions, metric: { label: "CPM", value: formatCurrency(data.cpm), trend: -7.8 } },
    { label: "Cliques", value: data.clicks, metric: { label: "CPC", value: formatCurrency(data.cpc), trend: 13.9 } },
    { label: "Mensagens", value: data.messages, metric: { label: "Custo por mensagem", value: formatCurrency(data.costPerMessage), trend: -22.1 } },
    { label: "Venda realizada", value: data.sales },
  ];

  const conversions = [
    { rate: ctr, label: "CTR" },
    { rate: messageRate, label: "Taxa de mensagens" },
    { rate: conversionRate, label: "Taxa de conversão" },
  ];

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <h3 className="text-lg font-semibold mb-4 text-center text-foreground">Funil de Vendas</h3>

      <div className="space-y-4">
        {stages.map((stage, index) => (
          <div key={stage.label} className="relative">
            {/* Caixa principal da etapa */}
            <div className="flex items-center gap-4">
              <div
                className={[
                  "funnel-card relative flex-1 rounded-lg px-6 py-4 shadow-subtle overflow-hidden",
                  "before:absolute before:inset-0 before:rounded-lg",
                  "before:bg-gradient-to-r before:from-emerald-700/25 before:to-emerald-600/15",
                  "before:border before:border-emerald-600/20",
                ].join(" ")}
                style={{ minHeight: "80px" }}
              >
                <div className="relative">
                  <div className="funnel-title text-sm mb-1">{stage.label}</div>
                  <div className="funnel-value text-2xl font-bold">
                    {stage.value.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Caixa de métrica (para as 3 primeiras etapas) */}
              {stage.metric && (
                <div className="bg-card border border-border rounded-lg px-4 py-3 min-w-[140px] shadow-subtle">
                  <div className="text-xs text-muted-foreground mb-1">{stage.metric.label}</div>
                  <div className="text-lg font-semibold text-foreground">{stage.metric.value}</div>
                  <div
                    className={`text-xs flex items-center gap-1 ${
                      stage.metric.trend > 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {stage.metric.trend > 0 ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {Math.abs(stage.metric.trend)}%
                  </div>
                </div>
              )}
            </div>

            {/* Taxa entre etapas */}
            {index < conversions.length && (
              <div className="flex items-center mt-2 mb-2">
                <div className="w-12" />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="w-8 h-0.5 bg-border" />
                  <span className="bg-card border border-border px-2 py-1 rounded text-xs text-foreground">
                    {conversions[index].label} {formatPercentage(conversions[index].rate)}
                  </span>
                  <div className="w-8 h-0.5 bg-border" />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
