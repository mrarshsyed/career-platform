import { CheckCircle, Circle } from 'lucide-react';

interface ProgressItem {
  id: string;
  label: string;
  description?: string;
  completed: boolean;
  value?: number;
}

interface ProgressTrackerWidgetProps {
  title: string;
  subtitle?: string;
  items: ProgressItem[];
  showPercentage?: boolean;
}

export function ProgressTrackerWidget({
  title,
  subtitle,
  items,
  showPercentage = true
}: ProgressTrackerWidgetProps) {
  const completedCount = items.filter(item => item.completed).length;
  const totalCount = items.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-neutral-200">
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
          {showPercentage && (
            <span className="text-sm font-semibold text-primary-600">{percentage}%</span>
          )}
        </div>
        {subtitle && <p className="text-sm text-neutral-500">{subtitle}</p>}
        <div className="w-full h-2 bg-neutral-200 rounded-full overflow-hidden mt-3">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-ai-500 rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
      </div>

      <div className="space-y-3">
        {items.map(item => (
          <div key={item.id} className="flex items-start gap-3">
            {item.completed ? (
              <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-neutral-300 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${item.completed ? 'text-neutral-900' : 'text-neutral-600'}`}>
                {item.label}
              </p>
              {item.description && (
                <p className="text-xs text-neutral-500 mt-0.5">{item.description}</p>
              )}
              {item.value !== undefined && (
                <div className="mt-2">
                  <div className="w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-500 rounded-full transition-all"
                      style={{ width: `${item.value}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-neutral-500 mt-1">{item.value}% complete</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
