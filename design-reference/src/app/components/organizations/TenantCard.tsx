import { Building2, Users, Briefcase, Sparkles, TrendingUp, MoreVertical, ExternalLink, Settings, Ban } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface TenantCardProps {
  tenant: {
    id: string;
    name: string;
    logo?: string;
    domain?: string;
    plan: 'starter' | 'professional' | 'enterprise' | 'trial';
    status: 'active' | 'trial' | 'suspended' | 'inactive';
    recruiterCount: number;
    jobsCount: number;
    candidatesCount: number;
    aiUsage: number;
    aiLimit: number;
    mrr: number;
    joinedDate: string;
    lastActive: string;
  };
  onSelect: () => void;
  onAction: (action: string) => void;
}

export function TenantCard({ tenant, onSelect, onAction }: TenantCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const planColors = {
    starter: 'bg-neutral-100 text-neutral-700',
    professional: 'bg-primary-100 text-primary-700',
    enterprise: 'bg-secondary-100 text-secondary-700',
    trial: 'bg-warning-100 text-warning-700'
  };

  const statusColors = {
    active: 'bg-success-100 text-success-700',
    trial: 'bg-warning-100 text-warning-700',
    suspended: 'bg-error-100 text-error-700',
    inactive: 'bg-neutral-100 text-neutral-700'
  };

  const aiUsagePercent = (tenant.aiUsage / tenant.aiLimit) * 100;

  return (
    <div className="relative bg-white border border-neutral-200 rounded-xl p-6 hover:shadow-lg transition-all group">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {tenant.logo ? (
            <img src={tenant.logo} alt={tenant.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-6 h-6 text-primary-600" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-neutral-900 truncate">{tenant.name}</h3>
            {tenant.domain && (
              <p className="text-sm text-neutral-500 truncate">{tenant.domain}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${planColors[tenant.plan]}`}>
                {tenant.plan.charAt(0).toUpperCase() + tenant.plan.slice(1)}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[tenant.status]}`}>
                {tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10" ref={menuRef}>
          <button
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            className="p-1 hover:bg-neutral-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="w-4 h-4 text-neutral-600" />
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-neutral-200 py-1 z-10">
              <button
                onClick={() => { onAction('view'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                View Details
              </button>
              <button
                onClick={() => { onAction('settings'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <div className="border-t border-neutral-100 my-1"></div>
              <button
                onClick={() => { onAction('suspend'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-error-600 hover:bg-error-50 transition-colors flex items-center gap-2"
              >
                <Ban className="w-4 h-4" />
                Suspend Tenant
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Users className="w-4 h-4 text-neutral-400" />
            <p className="text-xs text-neutral-500">Recruiters</p>
          </div>
          <p className="text-lg font-bold text-neutral-900">{tenant.recruiterCount}</p>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Briefcase className="w-4 h-4 text-neutral-400" />
            <p className="text-xs text-neutral-500">Jobs</p>
          </div>
          <p className="text-lg font-bold text-neutral-900">{tenant.jobsCount}</p>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <TrendingUp className="w-4 h-4 text-neutral-400" />
            <p className="text-xs text-neutral-500">MRR</p>
          </div>
          <p className="text-lg font-bold text-neutral-900">${(tenant.mrr / 1000).toFixed(1)}k</p>
        </div>
      </div>

      {/* AI Usage */}
      <div className="bg-gradient-to-r from-ai-50 to-primary-50 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-ai-600" />
            <span className="text-sm font-medium text-neutral-900">AI Usage</span>
          </div>
          <span className="text-sm font-semibold text-neutral-900">
            {tenant.aiUsage.toLocaleString()} / {tenant.aiLimit.toLocaleString()}
          </span>
        </div>
        <div className="w-full h-2 bg-white rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              aiUsagePercent > 90 ? 'bg-error-500' : aiUsagePercent > 70 ? 'bg-warning-500' : 'bg-ai-500'
            }`}
            style={{ width: `${Math.min(aiUsagePercent, 100)}%` }}
          ></div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-neutral-500 pt-3 border-t border-neutral-100">
        <span>Joined {tenant.joinedDate}</span>
        <span>Active {tenant.lastActive}</span>
      </div>

      {/* Click overlay */}
      <button
        onClick={onSelect}
        className="absolute inset-0 w-full h-full rounded-xl"
        aria-label={`View ${tenant.name} details`}
      ></button>
    </div>
  );
}
