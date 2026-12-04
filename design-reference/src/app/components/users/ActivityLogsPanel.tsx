import { useState } from 'react';
import { Activity, LogIn, UserPlus, Edit, Trash2, Sparkles, FileText, Download, Filter, Calendar } from 'lucide-react';

interface ActivityLog {
  id: string;
  user: string;
  action: string;
  type: 'login' | 'create' | 'edit' | 'delete' | 'ai_action' | 'export';
  details: string;
  timestamp: string;
  ipAddress?: string;
}

export function ActivityLogsPanel() {
  const [filterType, setFilterType] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('7d');

  const activityLogs: ActivityLog[] = [
    {
      id: '1',
      user: 'Sarah Chen',
      action: 'Logged in',
      type: 'login',
      details: 'Successful login from San Francisco, CA',
      timestamp: '2 minutes ago',
      ipAddress: '192.168.1.1'
    },
    {
      id: '2',
      user: 'Michael Rodriguez',
      action: 'Created user',
      type: 'create',
      details: 'Added new recruiter: Emma Thompson',
      timestamp: '15 minutes ago'
    },
    {
      id: '3',
      user: 'Admin User',
      action: 'Updated permissions',
      type: 'edit',
      details: 'Modified Recruiter role permissions',
      timestamp: '1 hour ago'
    },
    {
      id: '4',
      user: 'Lisa Anderson',
      action: 'AI auto-apply',
      type: 'ai_action',
      details: 'AI submitted 12 applications for candidate David Kim',
      timestamp: '2 hours ago'
    },
    {
      id: '5',
      user: 'Emma Wilson',
      action: 'Exported data',
      type: 'export',
      details: 'Downloaded user analytics report',
      timestamp: '3 hours ago'
    },
    {
      id: '6',
      user: 'James Martinez',
      action: 'Deleted job',
      type: 'delete',
      details: 'Removed expired job listing: Senior Designer',
      timestamp: '5 hours ago'
    },
    {
      id: '7',
      user: 'Sarah Chen',
      action: 'Profile updated',
      type: 'edit',
      details: 'Updated skills and experience',
      timestamp: '1 day ago'
    },
    {
      id: '8',
      user: 'AI System',
      action: 'Resume parsed',
      type: 'ai_action',
      details: 'Successfully parsed resume for new candidate',
      timestamp: '1 day ago'
    }
  ];

  const getActivityIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'login':
        return LogIn;
      case 'create':
        return UserPlus;
      case 'edit':
        return Edit;
      case 'delete':
        return Trash2;
      case 'ai_action':
        return Sparkles;
      case 'export':
        return Download;
      default:
        return Activity;
    }
  };

  const getActivityColor = (type: ActivityLog['type']) => {
    switch (type) {
      case 'login':
        return 'bg-neutral-100 text-neutral-600';
      case 'create':
        return 'bg-success-100 text-success-600';
      case 'edit':
        return 'bg-primary-100 text-primary-600';
      case 'delete':
        return 'bg-error-100 text-error-600';
      case 'ai_action':
        return 'bg-ai-100 text-ai-600';
      case 'export':
        return 'bg-secondary-100 text-secondary-600';
      default:
        return 'bg-neutral-100 text-neutral-600';
    }
  };

  const filteredLogs = filterType === 'all'
    ? activityLogs
    : activityLogs.filter(log => log.type === filterType);

  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-neutral-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">Activity Logs</h2>
            <p className="text-sm text-neutral-600 mt-1">Monitor all user actions and system events</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
            <Download className="w-4 h-4" />
            Export Logs
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-neutral-500" />
            <span className="text-sm font-medium text-neutral-700">Filter:</span>
          </div>
          <div className="flex items-center gap-2">
            {[
              { label: 'All', value: 'all' },
              { label: 'Logins', value: 'login' },
              { label: 'Created', value: 'create' },
              { label: 'Edited', value: 'edit' },
              { label: 'Deleted', value: 'delete' },
              { label: 'AI Actions', value: 'ai_action' },
              { label: 'Exports', value: 'export' }
            ].map((filter) => (
              <button
                key={filter.value}
                onClick={() => setFilterType(filter.value)}
                className={`
                  px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                  ${filterType === filter.value
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }
                `}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Calendar className="w-4 h-4 text-neutral-500" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Activity List */}
      <div className="divide-y divide-neutral-100 max-h-[600px] overflow-y-auto">
        {filteredLogs.map((log) => {
          const Icon = getActivityIcon(log.type);
          const colorClass = getActivityColor(log.type);

          return (
            <div key={log.id} className="p-4 hover:bg-neutral-50 transition-colors">
              <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg ${colorClass} flex-shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-1">
                    <div>
                      <p className="font-medium text-neutral-900">{log.action}</p>
                      <p className="text-sm text-neutral-600 mt-0.5">{log.details}</p>
                    </div>
                    <span className="text-xs text-neutral-500 flex-shrink-0">{log.timestamp}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-xs text-neutral-500">
                      <span className="font-medium">User:</span> {log.user}
                    </span>
                    {log.ipAddress && (
                      <span className="text-xs text-neutral-500">
                        <span className="font-medium">IP:</span> {log.ipAddress}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats Footer */}
      <div className="p-4 border-t border-neutral-200 bg-neutral-50">
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral-900">{activityLogs.filter(l => l.type === 'login').length}</p>
            <p className="text-xs text-neutral-600 mt-1">Logins</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral-900">{activityLogs.filter(l => l.type === 'create').length}</p>
            <p className="text-xs text-neutral-600 mt-1">Created</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral-900">{activityLogs.filter(l => l.type === 'edit').length}</p>
            <p className="text-xs text-neutral-600 mt-1">Modified</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-neutral-900">{activityLogs.filter(l => l.type === 'ai_action').length}</p>
            <p className="text-xs text-neutral-600 mt-1">AI Actions</p>
          </div>
        </div>
      </div>
    </div>
  );
}
