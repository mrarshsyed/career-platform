import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: LucideIcon;
  iconColor?: 'primary' | 'secondary' | 'ai' | 'success' | 'warning' | 'neutral';
  compact?: boolean;
}

export function MetricCard({
  label,
  value,
  change,
  changeLabel = 'vs last month',
  icon: Icon,
  iconColor = 'primary',
  compact = false
}: MetricCardProps) {
  const iconColorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    secondary: 'bg-secondary-50 text-secondary-600',
    ai: 'bg-ai-50 text-ai-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    neutral: 'bg-neutral-100 text-neutral-600'
  };

  const getTrendColor = (value: number) => {
    if (value > 0) return 'text-success-600';
    if (value < 0) return 'text-error-600';
    return 'text-neutral-500';
  };

  const getTrendIcon = (value: number) => {
    if (value > 0) return TrendingUp;
    if (value < 0) return TrendingDown;
    return Minus;
  };

  return (
    <div className={`bg-white rounded-xl border border-neutral-200 ${compact ? 'p-4' : 'p-6'} hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className={`text-neutral-500 mb-1 ${compact ? 'text-xs' : 'text-sm'}`}>{label}</p>
          <p className={`font-bold text-neutral-900 ${compact ? 'text-xl' : 'text-3xl'}`}>{value}</p>
          {change !== undefined && (
            <div className={`flex items-center gap-1.5 ${compact ? 'mt-1' : 'mt-3'}`}>
              {(() => {
                const TrendIcon = getTrendIcon(change);
                return <TrendIcon className={`w-3.5 h-3.5 ${getTrendColor(change)}`} />;
              })()}
              <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium ${getTrendColor(change)}`}>
                {change > 0 ? '+' : ''}{change}%
              </span>
              <span className={`${compact ? 'text-xs' : 'text-sm'} text-neutral-500`}>{changeLabel}</span>
            </div>
          )}
        </div>
        <div className={`${iconColorClasses[iconColor]} ${compact ? 'p-2' : 'p-3'} rounded-lg flex-shrink-0`}>
          <Icon className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
        </div>
      </div>
    </div>
  );
}
