import { Activity } from 'lucide-react';
import { ActivityLogsPanel } from '../components/users/ActivityLogsPanel';

export function ActivityLogs() {
  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-neutral-900">Activity Logs</h1>
                  <p className="text-neutral-600 mt-1">Monitor all platform activity and user actions</p>
                </div>
              </div>
            </div>

            {/* Activity Logs Panel */}
            <ActivityLogsPanel />
          </div>
  );
}
