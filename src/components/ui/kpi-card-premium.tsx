interface KpiProps {
  title: string;
  value: string;
  trend: number;
  performance?: 'good' | 'warning' | 'danger';
  isMain?: boolean;
  trendMode?: 'positive-is-good' | 'positive-is-bad';
}

export function Kpi({ title, value, trend, performance, isMain, trendMode }: KpiProps) {
  const isPositive = trend >= 0;

  const getTrendBadge = () => {
    if (!performance && trend === 0) return null;

    let bgColor = 'var(--color-text-tertiary)';
    let textColor = 'var(--color-text-tertiary)';

    const effectivePerformance = performance || (
      trendMode === 'positive-is-bad'
        ? (isPositive ? 'danger' : 'good')
        : (isPositive ? 'good' : 'danger')
    );

    if (effectivePerformance === 'good') {
      bgColor = '#EAF3DE';
      textColor = '#3B6D11';
    } else if (effectivePerformance === 'danger') {
      bgColor = '#FCEBEB';
      textColor = '#A32D2D';
    }

    return (
      <span
        className="px-2 py-0.5 rounded-full text-[10px] font-medium"
        style={{ backgroundColor: bgColor, color: textColor }}
      >
        {isPositive ? '↗' : '↘'} {isPositive ? '+' : ''}{trend.toFixed(1)}%
      </span>
    );
  };

  return (
    <div
      className={`transition-all duration-150 ease-in-out hover:brightness-95`}
      style={{
        background: 'var(--color-background-primary)',
        borderRadius: isMain ? 'var(--radius)' : 'var(--border-radius-md)',
        padding: isMain ? '24px' : '12px 16px',
        border: isMain ? '1px solid var(--highlight-border)' : '1px solid var(--color-border-tertiary)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: isMain ? '12px' : '4px',
        height: '100%',
        boxShadow: isMain ? 'var(--highlight-shadow)' : 'none'
      }}
    >
      <p
        className={isMain ? "text-[14px] font-medium opacity-50" : "text-[12px] opacity-70"}
        style={{ color: 'var(--color-text-secondary)', textTransform: 'lowercase' }}
      >
        {title}
      </p>
      <div className="flex items-baseline justify-between mt-auto">
        <p
          className={isMain ? "text-[28px] font-medium tracking-tight" : "text-[18px] font-medium leading-none"}
          style={{ color: 'var(--color-text-primary)' }}
        >
          {value}
        </p>
        <div className={isMain ? "scale-110 origin-right" : ""}>
          {getTrendBadge()}
        </div>
      </div>
    </div>
  );
}