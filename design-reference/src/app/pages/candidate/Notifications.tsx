import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Settings,
  Bell,
  Briefcase,
  Sparkles,
  User,
  TrendingUp,
  CheckCheck,
  Award,
  Star,
  BellOff,
  Trash2,
  Check,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type NotifCategory = 'applications' | 'opportunities' | 'profile' | 'career' | 'system';
type FilterTab = 'all' | NotifCategory;

interface Notification {
  id: number;
  category: NotifCategory;
  title: string;
  description: string;
  timestamp: string;
  group: 'today' | 'yesterday' | 'week';
  unread: boolean;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL_NOTIFICATIONS: Notification[] = [
  // Today — unread
  {
    id: 1,
    category: 'applications',
    title: 'Application Update',
    description: 'Your application for Principal Engineer at Vercel has moved to Interview stage.',
    timestamp: '2 min ago',
    group: 'today',
    unread: true,
  },
  {
    id: 2,
    category: 'applications',
    title: 'Interview Scheduled',
    description: 'Video interview scheduled: Jan 22 at 2:00 PM PST for Principal Engineer at Vercel.',
    timestamp: '15 min ago',
    group: 'today',
    unread: true,
  },
  {
    id: 3,
    category: 'opportunities',
    title: 'New Match Found',
    description: '98% match: Staff Engineer at Stripe. 3 of your top skills are required.',
    timestamp: '1 hr ago',
    group: 'today',
    unread: true,
  },
  {
    id: 4,
    category: 'opportunities',
    title: 'New Match Found',
    description: '91% match: Principal Engineer at GitHub. Matches your career direction goals.',
    timestamp: '2 hr ago',
    group: 'today',
    unread: true,
  },
  {
    id: 5,
    category: 'profile',
    title: 'Profile Strength Increased',
    description: 'Your profile strength increased to 87%. Add a certification to reach 90%.',
    timestamp: '3 hr ago',
    group: 'today',
    unread: true,
  },
  {
    id: 6,
    category: 'career',
    title: 'Career Insight',
    description: 'Senior Software Engineers with your skills earn $195k–$240k in San Francisco. Your target is competitive.',
    timestamp: '5 hr ago',
    group: 'today',
    unread: true,
  },
  // Yesterday — read
  {
    id: 7,
    category: 'applications',
    title: 'Application Update',
    description: 'Your application for Staff Engineer at Shopify was shortlisted.',
    timestamp: 'Yesterday, 4:30 PM',
    group: 'yesterday',
    unread: false,
  },
  {
    id: 8,
    category: 'profile',
    title: 'Skill Assessment',
    description: 'You scored 88% on AWS Cloud Practitioner. Badge added to your profile.',
    timestamp: 'Yesterday, 2:15 PM',
    group: 'yesterday',
    unread: false,
  },
  {
    id: 9,
    category: 'opportunities',
    title: 'New Match Found',
    description: '85% match: Engineering Manager at Figma. Your leadership experience is a strong signal.',
    timestamp: 'Yesterday, 10:00 AM',
    group: 'yesterday',
    unread: false,
  },
  {
    id: 10,
    category: 'profile',
    title: 'Profile Recommendation',
    description: 'Add your GitHub link to strengthen your developer profile.',
    timestamp: 'Yesterday, 9:00 AM',
    group: 'yesterday',
    unread: false,
  },
  // This week — read
  {
    id: 11,
    category: 'applications',
    title: 'Application Update',
    description: 'Your application for Senior Engineer at Figma has progressed to the technical screen stage.',
    timestamp: 'Mon, 3:45 PM',
    group: 'week',
    unread: false,
  },
  {
    id: 12,
    category: 'opportunities',
    title: 'New Match Found',
    description: '89% match: Platform Engineer at Cloudflare. Strong systems background match.',
    timestamp: 'Mon, 11:20 AM',
    group: 'week',
    unread: false,
  },
  {
    id: 13,
    category: 'career',
    title: 'Career Insight',
    description: 'Engineers with distributed systems expertise saw 23% faster hiring timelines this quarter.',
    timestamp: 'Sun, 9:00 AM',
    group: 'week',
    unread: false,
  },
  {
    id: 14,
    category: 'applications',
    title: 'Application Update',
    description: 'Your application for Platform Engineer at Stripe has been received and is under review.',
    timestamp: 'Sat, 2:00 PM',
    group: 'week',
    unread: false,
  },
  {
    id: 15,
    category: 'profile',
    title: 'Profile Tip',
    description: 'Profiles with portfolio links receive 2× more recruiter views. Add your work samples.',
    timestamp: 'Sat, 10:30 AM',
    group: 'week',
    unread: false,
  },
];

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'applications', label: 'Applications' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'profile', label: 'Profile' },
  { id: 'career', label: 'Career Insights' },
];

const GROUP_LABELS: Record<string, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'This Week',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function categoryIcon(cat: NotifCategory) {
  switch (cat) {
    case 'applications':
      return Briefcase;
    case 'opportunities':
      return Star;
    case 'profile':
      return User;
    case 'career':
      return TrendingUp;
    case 'system':
      return Bell;
    default:
      return Bell;
  }
}

function categoryIconColors(cat: NotifCategory): string {
  switch (cat) {
    case 'applications':
      return 'bg-primary-100 text-primary-600';
    case 'opportunities':
      return 'bg-success-100 text-success-600';
    case 'profile':
      return 'bg-warning-100 text-warning-600';
    case 'career':
      return 'bg-ai-100 text-ai-600';
    case 'system':
      return 'bg-neutral-100 text-neutral-500';
    default:
      return 'bg-neutral-100 text-neutral-500';
  }
}

function filterCount(notifications: Notification[], filter: FilterTab): number {
  if (filter === 'all') return notifications.filter((n) => n.unread).length;
  return notifications.filter((n) => n.category === filter && n.unread).length;
}

function totalCount(notifications: Notification[], filter: FilterTab): number {
  if (filter === 'all') return notifications.length;
  return notifications.filter((n) => n.category === filter).length;
}

// ─── Notification Item ────────────────────────────────────────────────────────

interface NotifItemProps {
  notif: Notification;
  selected: boolean;
  onSelect: (id: number) => void;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
  showCheckbox: boolean;
}

function NotifItem({ notif, selected, onSelect, onMarkRead, onDelete, showCheckbox }: NotifItemProps) {
  const [hovered, setHovered] = useState(false);
  const Icon = categoryIcon(notif.category);
  const iconColors = categoryIconColors(notif.category);

  return (
    <div
      className={`relative flex items-start gap-3 rounded-xl border p-4 transition-colors ${
        notif.unread
          ? 'bg-white border-neutral-200'
          : 'bg-white border-neutral-100'
      } ${hovered ? 'bg-neutral-50' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Checkbox (revealed on hover or when items selected) */}
      <div className="flex items-center pt-0.5">
        {(hovered || showCheckbox || selected) ? (
          <button
            onClick={() => onSelect(notif.id)}
            className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${
              selected
                ? 'bg-primary-600 border-primary-600'
                : 'border-neutral-300 bg-white hover:border-primary-400'
            }`}
          >
            {selected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
          </button>
        ) : (
          /* Unread dot placeholder — same width as checkbox */
          <div className="w-5 flex items-center justify-center">
            {notif.unread && (
              <div className="w-2 h-2 bg-primary-500 rounded-full" />
            )}
          </div>
        )}
      </div>

      {/* Icon */}
      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconColors}`}>
        <Icon className="w-4 h-4" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm leading-snug ${notif.unread ? 'font-semibold text-neutral-900' : 'font-medium text-neutral-700'}`}>
            {notif.title}
          </p>
          <span className="text-xs text-neutral-400 shrink-0 whitespace-nowrap">{notif.timestamp}</span>
        </div>
        <p className="text-sm text-neutral-500 mt-0.5 leading-relaxed">{notif.description}</p>
      </div>

      {/* Action buttons on hover */}
      {hovered && !selected && (
        <div className="absolute right-3 top-3 flex items-center gap-1 bg-white border border-neutral-100 rounded-lg shadow-sm px-1.5 py-1">
          {notif.unread && (
            <button
              onClick={() => onMarkRead(notif.id)}
              title="Mark as read"
              className="w-7 h-7 flex items-center justify-center rounded text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onDelete(notif.id)}
            title="Delete"
            className="w-7 h-7 flex items-center justify-center rounded text-neutral-400 hover:text-error-600 hover:bg-error-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function CandidateNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const unreadCount = notifications.filter((n) => n.unread).length;

  const filtered =
    activeFilter === 'all'
      ? notifications
      : notifications.filter((n) => n.category === activeFilter);

  // Group filtered notifications
  const groups: Array<{ key: 'today' | 'yesterday' | 'week'; items: Notification[] }> = [
    { key: 'today', items: filtered.filter((n) => n.group === 'today') },
    { key: 'yesterday', items: filtered.filter((n) => n.group === 'yesterday') },
    { key: 'week', items: filtered.filter((n) => n.group === 'week') },
  ].filter((g) => g.items.length > 0);

  const hasAny = filtered.length > 0;

  // Actions
  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const markRead = (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  };

  const deleteNotif = (id: number) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((n) => n.id)));
    }
  };

  const bulkMarkRead = () => {
    setNotifications((prev) =>
      prev.map((n) => (selected.has(n.id) ? { ...n, unread: false } : n))
    );
    setSelected(new Set());
  };

  const bulkDelete = () => {
    setNotifications((prev) => prev.filter((n) => !selected.has(n.id)));
    setSelected(new Set());
  };

  const showBulkBar = selected.size > 0;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">Notifications</h1>
        <p className="mt-1 text-neutral-500 text-sm">Stay updated on your applications and career.</p>
      </div>

      {/* Header row */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        {/* Unread count */}
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-neutral-500" />
          <span className="text-sm font-semibold text-neutral-900">
            {unreadCount} unread
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="text-sm font-semibold text-primary-600 hover:text-primary-700 disabled:text-neutral-300 disabled:cursor-not-allowed transition-colors"
          >
            Mark all as read
          </button>
          <button
            onClick={() => navigate('/candidate/settings')}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
            title="Notification settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b border-neutral-200 mb-6 overflow-x-auto">
        {FILTER_TABS.map((tab) => {
          const count = totalCount(notifications, tab.id);
          const unread = filterCount(notifications, tab.id);
          return (
            <button
              key={tab.id}
              onClick={() => { setActiveFilter(tab.id); setSelected(new Set()); }}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap ${
                activeFilter === tab.id
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700'
              }`}
            >
              {tab.label}
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                  activeFilter === tab.id
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                {count}
              </span>
              {unread > 0 && (
                <span className="w-2 h-2 bg-primary-500 rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Bulk action bar */}
      {showBulkBar && (
        <div className="flex items-center gap-3 bg-primary-50 border border-primary-100 rounded-xl px-4 py-3 mb-4">
          <button
            onClick={selectAll}
            className="flex items-center gap-2 text-sm font-semibold text-primary-700"
          >
            <div
              className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                selected.size === filtered.length
                  ? 'bg-primary-600 border-primary-600'
                  : 'border-primary-400 bg-white'
              }`}
            >
              {selected.size === filtered.length && (
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
              )}
            </div>
            {selected.size === filtered.length ? 'Deselect all' : 'Select all'}
          </button>
          <span className="text-xs text-neutral-400">
            {selected.size} selected
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={bulkMarkRead}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              Mark read
            </button>
            <button
              onClick={bulkDelete}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-lg bg-error-50 border border-error-100 text-error-600 hover:bg-error-100 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Notification list */}
      {!hasAny ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
            <BellOff className="w-7 h-7 text-neutral-400" />
          </div>
          <h3 className="text-base font-semibold text-neutral-900 mb-1">No notifications in this category</h3>
          <p className="text-sm text-neutral-500 mb-4">You're all caught up here.</p>
          <button
            onClick={() => navigate('/candidate/settings')}
            className="text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
          >
            Update notification preferences
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.key}>
              {/* Group header */}
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  {GROUP_LABELS[group.key]}
                </span>
                <div className="flex-1 h-px bg-neutral-100" />
                {group.key === 'today' && (
                  <span className="text-xs font-semibold text-primary-600">
                    {group.items.filter((n) => n.unread).length} new
                  </span>
                )}
              </div>

              {/* Items */}
              <div className="space-y-2">
                {group.items.map((notif) => (
                  <NotifItem
                    key={notif.id}
                    notif={notif}
                    selected={selected.has(notif.id)}
                    onSelect={toggleSelect}
                    onMarkRead={markRead}
                    onDelete={deleteNotif}
                    showCheckbox={showBulkBar}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      {hasAny && (
        <div className="mt-8 pt-6 border-t border-neutral-100 flex items-center justify-between">
          <p className="text-xs text-neutral-400">
            Showing {filtered.length} notification{filtered.length !== 1 ? 's' : ''}
          </p>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-neutral-300" />
            <span className="text-xs text-neutral-400">
              Powered by CareerAI
            </span>
            <Sparkles className="w-3.5 h-3.5 text-ai-400" />
          </div>
        </div>
      )}
    </div>
  );
}
