import { User, Briefcase, Sparkles, DollarSign, FileCheck, Award, Clock } from 'lucide-react';

interface Activity {
  id: string;
  type: 'candidate' | 'job' | 'ai_match' | 'subscription' | 'verification' | 'assessment';
  title: string;
  description: string;
  time: string;
  metadata?: string;
}

interface LiveActivityFeedProps {
  activities: Activity[];
  maxItems?: number;
}

export function LiveActivityFeed({ activities, maxItems = 10 }: LiveActivityFeedProps) {
  const displayActivities = activities.slice(0, maxItems);

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'candidate':
        return User;
      case 'job':
        return Briefcase;
      case 'ai_match':
        return Sparkles;
      case 'subscription':
        return DollarSign;
      case 'verification':
        return FileCheck;
      case 'assessment':
        return Award;
      default:
        return Clock;
    }
  };

  const getActivityColor = (type: Activity['type']) => {
    switch (type) {
      case 'candidate':
        return 'bg-primary-100 text-primary-600';
      case 'job':
        return 'bg-secondary-100 text-secondary-600';
      case 'ai_match':
        return 'bg-ai-100 text-ai-600';
      case 'subscription':
        return 'bg-success-100 text-success-600';
      case 'verification':
        return 'bg-warning-100 text-warning-600';
      case 'assessment':
        return 'bg-neutral-100 text-neutral-600';
      default:
        return 'bg-neutral-100 text-neutral-600';
    }
  };

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">Live Activity</h3>
          <p className="text-sm text-neutral-500 mt-1">Real-time platform events</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-success-500"></span>
          </span>
          <span className="text-sm font-medium text-success-700">Live</span>
        </div>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {displayActivities.map((activity) => {
          const Icon = getActivityIcon(activity.type);
          const colorClass = getActivityColor(activity.type);

          return (
            <div
              key={activity.id}
              className="flex items-start gap-3 p-3 hover:bg-neutral-50 rounded-lg transition-colors"
            >
              <div className={`p-2 rounded-lg ${colorClass} flex-shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-neutral-900">{activity.title}</p>
                <p className="text-xs text-neutral-600 mt-0.5">{activity.description}</p>
                {activity.metadata && (
                  <p className="text-xs text-neutral-500 mt-1">{activity.metadata}</p>
                )}
              </div>
              <span className="text-xs text-neutral-500 flex-shrink-0">{activity.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
