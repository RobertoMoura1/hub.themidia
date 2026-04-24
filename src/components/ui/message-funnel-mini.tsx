import { ArrowRight, Eye, MousePointer, MessageCircle, MessageSquare, CheckCircle } from "lucide-react";

interface MessageFunnelMiniProps {
  impressions: number;
  clicks: number;
  messages: number;
  conversations: number;
  qualified: number;
}

export function MessageFunnelMini({ impressions, clicks, messages, conversations, qualified }: MessageFunnelMiniProps) {
  const calculateRate = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current / previous) * 100).toFixed(1);
  };

  const stages = [
    {
      icon: Eye,
      label: "Impressões",
      value: impressions,
      rate: null,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/20"
    },
    {
      icon: MousePointer,
      label: "Cliques",
      value: clicks,
      rate: calculateRate(clicks, impressions),
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/20"
    },
    {
      icon: MessageCircle,
      label: "Mensagens",
      value: messages,
      rate: calculateRate(messages, clicks),
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/20"
    },
    {
      icon: MessageSquare,
      label: "Conversas",
      value: conversations,
      rate: calculateRate(conversations, messages),
      color: "text-amber-500",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/20"
    },
    {
      icon: CheckCircle,
      label: "Qualificados",
      value: qualified,
      rate: calculateRate(qualified, conversations),
      color: "text-rose-500",
      bgColor: "bg-rose-500/10",
      borderColor: "border-rose-500/20"
    }
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 md:gap-4 overflow-x-auto pb-2">
        {stages.map((stage, index) => {
          const Icon = stage.icon;
          return (
            <div key={stage.label} className="flex items-center gap-2 md:gap-4">
              <div className={`funnel-mini-card flex-1 min-w-[140px] ${stage.bgColor} border ${stage.borderColor}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2 rounded-lg ${stage.bgColor}`}>
                    <Icon className={`h-5 w-5 ${stage.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{stage.label}</p>
                    <p className="text-2xl font-bold text-foreground">{stage.value.toLocaleString('pt-BR')}</p>
                  </div>
                </div>
                {stage.rate && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Taxa:</span>
                    <span className={`text-sm font-semibold ${stage.color}`}>{stage.rate}%</span>
                  </div>
                )}
                {stage.rate === null && (
                  <div className="h-5"></div>
                )}
              </div>
              {index < stages.length - 1 && (
                <ArrowRight className="h-5 w-5 text-muted-foreground flex-shrink-0 hidden md:block" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
