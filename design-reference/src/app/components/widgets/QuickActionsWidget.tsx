import { LucideIcon } from 'lucide-react';

interface QuickAction {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  onClick: () => void;
  color?: 'primary' | 'secondary' | 'ai' | 'success';
}

interface QuickActionsWidgetProps {
  title: string;
  actions: QuickAction[];
}

export function QuickActionsWidget({ title, actions }: QuickActionsWidgetProps) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600 hover:bg-primary-100',
    secondary: 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100',
    ai: 'bg-ai-50 text-ai-600 hover:bg-ai-100',
    success: 'bg-success-50 text-success-600 hover:bg-success-100'
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-neutral-200">
      <h3 className="text-lg font-semibold text-neutral-900 mb-4">{title}</h3>
      <div className="grid grid-cols-1 gap-3">
        {actions.map(action => (
          <button
            key={action.id}
            onClick={action.onClick}
            className={`
              flex items-center gap-3 p-4 rounded-lg transition-all text-left
              ${colorClasses[action.color || 'primary']}
            `}
          >
            <action.icon className="w-5 h-5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{action.label}</p>
              {action.description && (
                <p className="text-xs opacity-80 mt-0.5">{action.description}</p>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
