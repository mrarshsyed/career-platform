import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: string;
    direction: 'up' | 'down';
    label: string;
  };
  iconColor?: 'primary' | 'secondary' | 'ai' | 'success' | 'warning' | 'neutral';
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  iconColor = 'primary'
}: StatsCardProps) {
  const iconColorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    secondary: 'bg-secondary-50 text-secondary-600',
    ai: 'bg-ai-50 text-ai-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    neutral: 'bg-neutral-100 text-neutral-600'
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-neutral-200 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-5">
        <div className="flex-1">
          <p className="text-sm text-neutral-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-neutral-900">{value}</p>
        </div>
        <div className={`p-3 rounded-lg flex-shrink-0 ${iconColorClasses[iconColor]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {trend && (
        <div className="flex items-center gap-2 text-sm">
          {trend.direction === 'up' ? (
            <TrendingUp className="w-4 h-4 text-success-600" />
          ) : (
            <TrendingDown className="w-4 h-4 text-error-600" />
          )}
          <span className={`font-medium ${trend.direction === 'up' ? 'text-success-600' : 'text-error-600'}`}>
            {trend.value}
          </span>
          <span className="text-neutral-500">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
