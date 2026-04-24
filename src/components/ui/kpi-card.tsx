interface KpiCardProps {
  title: string;
  value: string;
  trend: number;
}

export function KpiCard({ title, value, trend }: KpiCardProps) {
  const isPositive = trend >= 0;
  
  return (
    <div className="kpi-card">
      <p className="text-sm text-muted-foreground font-medium">{title}</p>
      <p className="kpi-value">{value}</p>
      <div className="flex items-center">
        <span className={`kpi-trend ${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? '↗' : '↘'} {isPositive ? '+' : ''}{trend.toFixed(1)}% vs período anterior
        </span>
      </div>
    </div>
  );
}