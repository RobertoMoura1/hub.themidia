import { AlertTriangle, TrendingUp, Info } from "lucide-react";
import { LucideIcon } from "lucide-react";

interface Alert {
  id: string;
  type: 'warning' | 'danger' | 'info';
  title: string;
  message: string;
  icon: LucideIcon;
  severity: 'high' | 'medium' | 'low';
}

interface SmartAlertsProps {
  kpis: {
    cpm: number;
    cpc: number;
    costPerMessage: number;
    conversas: number;
    clicks: number;
  };
}

export function SmartAlerts({ kpis }: SmartAlertsProps) {
  const generateAlerts = (): Alert[] => {
    const alerts: Alert[] = [];

    // CPM alto
    if (kpis.cpm > 50) {
      alerts.push({
        id: 'cpm-high',
        type: 'warning',
        title: 'CPM Alto',
        message: `CPM em R$ ${kpis.cpm.toFixed(2)} está acima do ideal (>R$ 50). Considere revisar segmentação.`,
        icon: TrendingUp,
        severity: 'high'
      });
    }

    // CPC alto
    if (kpis.cpc > 5) {
      alerts.push({
        id: 'cpc-high',
        type: 'warning',
        title: 'CPC Alto',
        message: `CPC em R$ ${kpis.cpc.toFixed(2)} está elevado (>R$ 5). Revise criativos e públicos.`,
        icon: TrendingUp,
        severity: 'high'
      });
    }

    // Custo por mensagem alto
    if (kpis.costPerMessage > 20) {
      alerts.push({
        id: 'cost-message-high',
        type: 'danger',
        title: 'Custo por Mensagem Alto',
        message: `R$ ${kpis.costPerMessage.toFixed(2)} por mensagem está muito alto (>R$ 20). Otimização urgente necessária.`,
        icon: AlertTriangle,
        severity: 'high'
      });
    }

    // CTR baixo
    const ctr = kpis.clicks > 0 && kpis.conversas > 0 ? (kpis.clicks / kpis.conversas) * 100 : 0;
    if (ctr > 0 && ctr < 1) {
      alerts.push({
        id: 'ctr-low',
        type: 'info',
        title: 'CTR Baixo',
        message: `Taxa de cliques em ${ctr.toFixed(2)}% pode ser melhorada. Teste novos criativos.`,
        icon: Info,
        severity: 'low'
      });
    }

    // Sem alertas - tudo ok
    if (alerts.length === 0) {
      alerts.push({
        id: 'all-good',
        type: 'info',
        title: 'Desempenho Saudável',
        message: 'Todas as métricas estão dentro dos parâmetros esperados. Continue monitorando!',
        icon: Info,
        severity: 'low'
      });
    }

    return alerts.sort((a, b) => {
      const severityOrder = { high: 3, medium: 2, low: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  };

  const alerts = generateAlerts();

  const getAlertClasses = (type: Alert['type']) => {
    switch (type) {
      case 'danger':
        return 'alert-card danger border-rose-500';
      case 'warning':
        return 'alert-card warning border-yellow-500';
      case 'info':
        return 'alert-card info border-blue-500';
      default:
        return 'alert-card';
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold mb-4">⚠️ Alertas Inteligentes</h3>
      <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
        {alerts.map((alert) => {
          const Icon = alert.icon;
          return (
            <div key={alert.id} className={getAlertClasses(alert.type)}>
              <div className="flex items-start gap-3">
                <div className={`flex-shrink-0 p-2 rounded-lg ${
                  alert.type === 'danger' ? 'bg-rose-500/10' :
                  alert.type === 'warning' ? 'bg-yellow-500/10' :
                  'bg-blue-500/10'
                }`}>
                  <Icon className={`h-5 w-5 ${
                    alert.type === 'danger' ? 'text-rose-500' :
                    alert.type === 'warning' ? 'text-yellow-500' :
                    'text-blue-500'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm mb-1">{alert.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{alert.message}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
