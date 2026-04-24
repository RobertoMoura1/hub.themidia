interface PerformanceBadgeProps {
  status: 'good' | 'regular' | 'bad';
}

export function PerformanceBadge({ status }: PerformanceBadgeProps) {
  const variants = {
    good: {
      label: 'Bom',
      className: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
    },
    regular: {
      label: 'Regular',
      className: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20'
    },
    bad: {
      label: 'Ruim',
      className: 'bg-rose-500/10 text-rose-600 border-rose-500/20'
    }
  };

  const { label, className } = variants[status];

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium border ${className}`}>
      {label}
    </span>
  );
}
