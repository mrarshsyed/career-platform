import {
  Search,
  Bell,
  Sparkles,
  ChevronDown,
  Building2,
  Settings,
  LogOut,
  User,
  HelpCircle,
  Zap,
  Command,
  ChevronRight
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';

interface TopNavProps {
  breadcrumbs?: { label: string; href?: string }[];
  workspaceName?: string;
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  notificationCount?: number;
}

export function TopNav({
  breadcrumbs = [{ label: 'Dashboard' }],
  workspaceName = 'Acme Corp',
  userName = 'John Doe',
  userEmail = 'john@acme.com',
  userAvatar,
  notificationCount = 3
}: TopNavProps) {
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const aiAssistantRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(event.target as Node)) {
        setShowWorkspaceMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (aiAssistantRef.current && !aiAssistantRef.current.contains(event.target as Node)) {
        setShowAiAssistant(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = [
    {
      id: 1,
      type: 'ai-insight',
      title: 'New AI Career Insight',
      message: 'Your profile matches 5 new senior roles',
      time: '2m ago',
      unread: true
    },
    {
      id: 2,
      type: 'application',
      title: 'Application Update',
      message: 'Stripe moved your application to interview stage',
      time: '1h ago',
      unread: true
    },
    {
      id: 3,
      type: 'system',
      title: 'Profile Completion',
      message: 'Complete your skills assessment to improve matches',
      time: '3h ago',
      unread: false
    }
  ];

  return (
    <header className="bg-white/80 backdrop-blur-sm border-b border-neutral-200 sticky top-0 z-40">
      <div className="h-16 px-6 flex items-center justify-between gap-6">
        {/* Left Section - Breadcrumbs */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {breadcrumbs.map((crumb, index) => (
            <div key={index} className="flex items-center gap-2">
              {index > 0 && <ChevronRight className="w-4 h-4 text-neutral-400 flex-shrink-0" />}
              {crumb.href ? (
                <Link
                  to={crumb.href}
                  className="text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors truncate"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-sm font-medium text-neutral-900 truncate">
                  {crumb.label}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Center Section - Global Search */}
        <div className="flex-1 max-w-2xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search jobs, candidates, analytics... (⌘K)"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className={`
                w-full pl-10 pr-4 py-2 bg-neutral-100 border border-transparent rounded-lg text-sm
                placeholder:text-neutral-500
                focus:outline-none focus:bg-white focus:border-primary-300 focus:ring-2 focus:ring-primary-100
                transition-all
              `}
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 bg-white border border-neutral-200 rounded text-xs text-neutral-500 font-mono">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center gap-2">
          {/* Workspace Switcher */}
          <div className="relative" ref={workspaceMenuRef}>
            <button
              onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              <Building2 className="w-4 h-4 text-neutral-600" />
              <span className="text-sm font-medium text-neutral-900">{workspaceName}</span>
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            </button>

            {/* Workspace Menu Dropdown */}
            {showWorkspaceMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-neutral-200 py-2">
                <div className="px-3 py-2 border-b border-neutral-100">
                  <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Workspaces</p>
                </div>
                <div className="py-1">
                  <button className="w-full px-3 py-2 text-left hover:bg-neutral-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-primary-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">Acme Corp</p>
                        <p className="text-xs text-neutral-500">Current workspace</p>
                      </div>
                    </div>
                  </button>
                  <button className="w-full px-3 py-2 text-left hover:bg-neutral-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-secondary-100 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-secondary-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">TechStart Inc</p>
                        <p className="text-xs text-neutral-500">Switch workspace</p>
                      </div>
                    </div>
                  </button>
                </div>
                <div className="border-t border-neutral-100 pt-1 mt-1">
                  <button className="w-full px-3 py-2 text-left text-sm font-medium text-primary-600 hover:bg-primary-50 transition-colors">
                    + Create new workspace
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="w-px h-6 bg-neutral-200"></div>

          {/* AI Assistant */}
          <div className="relative" ref={aiAssistantRef}>
            <button
              onClick={() => setShowAiAssistant(!showAiAssistant)}
              className="p-2 hover:bg-gradient-to-r hover:from-primary-50 hover:to-ai-50 rounded-lg transition-all relative group"
              title="AI Assistant"
            >
              <Sparkles className="w-5 h-5 text-ai-600 group-hover:text-ai-700" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-ai-500 rounded-full animate-pulse"></span>
            </button>

            {/* AI Assistant Quick Access */}
            {showAiAssistant && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-neutral-200 overflow-hidden">
                <div className="bg-gradient-to-r from-primary-50 to-ai-50 px-4 py-3 border-b border-primary-200">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-ai-600" />
                    <h3 className="text-sm font-semibold text-neutral-900">AI Career Assistant</h3>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">Ask me anything about your career</p>
                </div>
                <div className="p-3 space-y-2">
                  <button className="w-full px-3 py-2 text-left hover:bg-neutral-50 rounded-md transition-colors">
                    <p className="text-sm font-medium text-neutral-900">Analyze my profile</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Get AI insights on your strengths</p>
                  </button>
                  <button className="w-full px-3 py-2 text-left hover:bg-neutral-50 rounded-md transition-colors">
                    <p className="text-sm font-medium text-neutral-900">Find matching jobs</p>
                    <p className="text-xs text-neutral-500 mt-0.5">AI-powered job recommendations</p>
                  </button>
                  <button className="w-full px-3 py-2 text-left hover:bg-neutral-50 rounded-md transition-colors">
                    <p className="text-sm font-medium text-neutral-900">Career roadmap</p>
                    <p className="text-xs text-neutral-500 mt-0.5">Plan your next career move</p>
                  </button>
                </div>
                <div className="border-t border-neutral-100 p-3">
                  <button className="w-full px-4 py-2 bg-gradient-to-r from-primary-600 to-ai-600 text-white rounded-md text-sm font-medium hover:shadow-lg transition-all">
                    Open AI Assistant
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-neutral-100 rounded-lg transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5 text-neutral-600" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-error-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                  {notificationCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-neutral-200 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-neutral-900">Notifications</h3>
                  <button className="text-xs font-medium text-primary-600 hover:text-primary-700">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.map(notification => (
                    <button
                      key={notification.id}
                      className={`
                        w-full px-4 py-3 text-left hover:bg-neutral-50 transition-colors border-b border-neutral-100
                        ${notification.unread ? 'bg-primary-50/30' : ''}
                      `}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`
                          p-2 rounded-lg flex-shrink-0
                          ${notification.type === 'ai-insight' ? 'bg-ai-100' : ''}
                          ${notification.type === 'application' ? 'bg-primary-100' : ''}
                          ${notification.type === 'system' ? 'bg-neutral-100' : ''}
                        `}>
                          {notification.type === 'ai-insight' && <Sparkles className="w-4 h-4 text-ai-600" />}
                          {notification.type === 'application' && <Zap className="w-4 h-4 text-primary-600" />}
                          {notification.type === 'system' && <Bell className="w-4 h-4 text-neutral-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-neutral-900">{notification.title}</p>
                          <p className="text-xs text-neutral-600 mt-0.5">{notification.message}</p>
                          <p className="text-xs text-neutral-500 mt-1">{notification.time}</p>
                        </div>
                        {notification.unread && (
                          <span className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0 mt-1"></span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="px-4 py-3 border-t border-neutral-100">
                  <button className="w-full text-center text-sm font-medium text-primary-600 hover:text-primary-700">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="w-px h-6 bg-neutral-200"></div>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              {userAvatar ? (
                <img src={userAvatar} alt={userName} className="w-8 h-8 rounded-full" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                  <span className="text-sm font-medium text-primary-700">
                    {userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            </button>

            {/* User Menu Dropdown */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-neutral-200 py-2">
                <div className="px-3 py-2 border-b border-neutral-100">
                  <p className="text-sm font-medium text-neutral-900">{userName}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{userEmail}</p>
                </div>
                <div className="py-1">
                  <button className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Profile
                  </button>
                  <button className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                  <button className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2">
                    <HelpCircle className="w-4 h-4" />
                    Help & Support
                  </button>
                </div>
                <div className="border-t border-neutral-100 pt-1 mt-1">
                  <button
                    onClick={() => { setShowUserMenu(false); navigate('/candidate/home'); }}
                    className="w-full px-3 py-2 text-left text-sm text-primary-600 hover:bg-primary-50 transition-colors flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    Switch to Candidate View
                  </button>
                  <button className="w-full px-3 py-2 text-left text-sm text-error-600 hover:bg-error-50 transition-colors flex items-center gap-2">
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
