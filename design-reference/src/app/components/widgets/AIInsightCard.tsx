import { Sparkles, ArrowRight } from 'lucide-react';

interface AIInsightCardProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  metrics?: { label: string; value: string }[];
}

export function AIInsightCard({
  title,
  description,
  actionLabel = 'View Details',
  onAction,
  metrics
}: AIInsightCardProps) {
  return (
    <div className="bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-200 rounded-xl p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
          <Sparkles className="w-5 h-5 text-ai-500" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-base font-semibold text-neutral-900 mb-1">{title}</h4>
          <p className="text-sm text-neutral-700">{description}</p>
        </div>
      </div>

      {metrics && metrics.length > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          {metrics.map((metric, index) => (
            <div key={index} className="bg-white/60 rounded-lg p-3">
              <p className="text-xs text-neutral-600 mb-1">{metric.label}</p>
              <p className="text-lg font-semibold text-neutral-900">{metric.value}</p>
            </div>
          ))}
        </div>
      )}

      {onAction && (
        <button
          onClick={onAction}
          className="flex items-center gap-2 text-sm font-medium text-primary-700 hover:text-primary-800 transition-colors group"
        >
          {actionLabel}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      )}
    </div>
  );
}
