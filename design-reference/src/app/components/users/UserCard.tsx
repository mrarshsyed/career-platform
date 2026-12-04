import { User, Building2, Calendar, MoreVertical, Mail, Shield } from 'lucide-react';

interface UserCardProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: 'super_admin' | 'tenant_admin' | 'recruiter' | 'candidate';
    status: 'active' | 'inactive' | 'suspended';
    company?: string;
    lastActive: string;
    avatar?: string;
  };
  onSelect: () => void;
  onAction: (action: string) => void;
}

export function UserCard({ user, onSelect, onAction }: UserCardProps) {
  const roleStyles = {
    super_admin: { bg: 'bg-primary-50', text: 'text-primary-700', border: 'border-primary-200', label: 'Super Admin' },
    tenant_admin: { bg: 'bg-secondary-50', text: 'text-secondary-700', border: 'border-secondary-200', label: 'Tenant Admin' },
    recruiter: { bg: 'bg-ai-50', text: 'text-ai-700', border: 'border-ai-200', label: 'Recruiter' },
    candidate: { bg: 'bg-neutral-100', text: 'text-neutral-700', border: 'border-neutral-200', label: 'Candidate' }
  };

  const statusStyles = {
    active: { bg: 'bg-success-50', text: 'text-success-700', dot: 'bg-success-500' },
    inactive: { bg: 'bg-neutral-100', text: 'text-neutral-600', dot: 'bg-neutral-400' },
    suspended: { bg: 'bg-error-50', text: 'text-error-700', dot: 'bg-error-500' }
  };

  const roleStyle = roleStyles[user.role];
  const statusStyle = statusStyles[user.status];

  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-4 hover:shadow-md transition-all cursor-pointer group">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
              <User className="w-6 h-6 text-primary-600" />
            </div>
          )}
          <span className={`absolute bottom-0 right-0 w-3 h-3 ${statusStyle.dot} rounded-full border-2 border-white`}></span>
        </div>

        {/* User Info */}
        <div className="flex-1 min-w-0" onClick={onSelect}>
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-neutral-900 truncate">{user.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <p className="text-sm text-neutral-600 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAction('menu');
              }}
              className="p-1 hover:bg-neutral-100 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreVertical className="w-4 h-4 text-neutral-500" />
            </button>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}>
              <Shield className="w-3 h-3" />
              {roleStyle.label}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`}></span>
              {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
            </span>
            {user.company && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700">
                <Building2 className="w-3 h-3" />
                {user.company}
              </span>
            )}
          </div>

          {/* Last Active */}
          <div className="flex items-center gap-1.5 mt-3 text-xs text-neutral-500">
            <Calendar className="w-3.5 h-3.5" />
            Last active {user.lastActive}
          </div>
        </div>
      </div>
    </div>
  );
}
