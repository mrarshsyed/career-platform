import { Sparkles, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';

interface InsightMetric {
  label: string;
  value: string;
  trend?: 'up' | 'down' | 'neutral';
}

interface AIInsightPanelProps {
  title: string;
  description: string;
  insights: InsightMetric[];
  severity?: 'info' | 'success' | 'warning' | 'critical';
  actionLabel?: string;
  onAction?: () => void;
}

export function AIInsightPanel({
  title,
  description,
  insights,
  severity = 'info',
  actionLabel,
  onAction
}: AIInsightPanelProps) {
  const severityStyles = {
    info: {
      bg: 'from-primary-50 to-ai-50',
      border: 'border-primary-200',
      icon: Sparkles,
      iconColor: 'text-ai-600'
    },
    success: {
      bg: 'from-success-50 to-primary-50',
      border: 'border-success-200',
      icon: CheckCircle,
      iconColor: 'text-success-600'
    },
    warning: {
      bg: 'from-warning-50 to-secondary-50',
      border: 'border-warning-200',
      icon: AlertCircle,
      iconColor: 'text-warning-600'
    },
    critical: {
      bg: 'from-error-50 to-warning-50',
      border: 'border-error-200',
      icon: AlertCircle,
      iconColor: 'text-error-600'
    }
  };

  const style = severityStyles[severity];
  const Icon = style.icon;

  return (
    <div className={`bg-gradient-to-br ${style.bg} border ${style.border} rounded-xl p-6`}>
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-white rounded-lg shadow-sm">
          <Icon className={`w-5 h-5 ${style.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-neutral-900 mb-1">{title}</h3>
          <p className="text-sm text-neutral-700">{description}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {insights.map((insight, index) => (
          <div key={index} className="bg-white/70 backdrop-blur-sm rounded-lg p-3">
            <p className="text-xs text-neutral-600 mb-1">{insight.label}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-lg font-bold text-neutral-900">{insight.value}</p>
              {insight.trend && (
                <TrendingUp
                  className={`w-3.5 h-3.5 ${
                    insight.trend === 'up' ? 'text-success-600' :
                    insight.trend === 'down' ? 'text-error-600 rotate-180' :
                    'text-neutral-400'
                  }`}
                />
              )}
            </div>
          </div>
        ))}
      </div>

      {onAction && actionLabel && (
        <button
          onClick={onAction}
          className="w-full px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg text-sm font-medium text-neutral-900 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
