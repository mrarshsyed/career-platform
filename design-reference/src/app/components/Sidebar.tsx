import {
  LayoutDashboard,
  Briefcase,
  Users,
  Target,
  BarChart3,
  Sparkles,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Building2,
  UserCircle,
  FileText,
  Zap,
  Award,
  TrendingUp,
  Shield,
  Activity,
  Layout,
  ExternalLink
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router';

interface SidebarProps {
  userRole?: 'admin' | 'recruiter' | 'candidate';
}

export function Sidebar({ userRole = 'admin' }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navigate = useNavigate();

  // Navigation items based on user role
  const getNavigationItems = () => {
    const commonItems = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        section: 'main',
        path: '/dashboard'
      }
    ];

    if (userRole === 'admin') {
      return [
        ...commonItems,
        {
          id: 'organizations',
          label: 'Organizations',
          icon: Building2,
          section: 'main',
          path: '/organizations'
        },
        {
          id: 'candidates',
          label: 'Candidates',
          icon: Users,
          section: 'main',
          path: '/candidates',
          badge: '2,450'
        },
        {
          id: 'user-management',
          label: 'User Management',
          icon: UserCircle,
          section: 'users',
          path: '/user-management'
        },
        {
          id: 'users',
          label: 'Admin Users',
          icon: Shield,
          section: 'users',
          path: '/users'
        },
        {
          id: 'roles',
          label: 'Roles & Permissions',
          icon: Shield,
          section: 'users',
          path: '/roles'
        },
        {
          id: 'activity',
          label: 'Activity Logs',
          icon: Activity,
          section: 'main',
          path: '/activity'
        },
        {
          id: 'recruiters',
          label: 'Recruiters',
          icon: UserCircle,
          section: 'main',
          path: '/recruiters'
        },
        {
          id: 'jobs',
          label: 'Jobs',
          icon: Briefcase,
          section: 'main',
          path: '/jobs',
          badge: '127'
        },
        {
          id: 'ai-insights',
          label: 'AI Insights',
          icon: Sparkles,
          section: 'intelligence',
          path: '/ai-insights',
          highlight: true
        },
        {
          id: 'analytics',
          label: 'Analytics',
          icon: BarChart3,
          section: 'intelligence',
          path: '/analytics'
        },
        {
          id: 'assessments',
          label: 'Assessments',
          icon: Award,
          section: 'intelligence',
          path: '/assessments'
        },
        {
          id: 'reports',
          label: 'Reports',
          icon: FileText,
          section: 'settings',
          path: '/reports'
        },
        {
          id: 'brand-kit',
          label: 'Brand Kit',
          icon: Zap,
          section: 'settings',
          path: '/brand-kit'
        },
        {
          id: 'components',
          label: 'Components',
          icon: Layout,
          section: 'settings',
          path: '/components'
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
          section: 'settings',
          path: '/settings'
        }
      ];
    }

    if (userRole === 'recruiter') {
      return [
        ...commonItems,
        {
          id: 'jobs',
          label: 'Jobs',
          icon: Briefcase,
          section: 'main',
          path: '/jobs',
          badge: '12'
        },
        {
          id: 'candidates',
          label: 'Candidates',
          icon: Users,
          section: 'main',
          path: '/candidates',
          badge: '89'
        },
        {
          id: 'pipeline',
          label: 'Pipeline',
          icon: TrendingUp,
          section: 'main',
          path: '/pipeline'
        },
        {
          id: 'ai-matching',
          label: 'AI Matching',
          icon: Sparkles,
          section: 'intelligence',
          path: '/ai-matching',
          highlight: true
        },
        {
          id: 'analytics',
          label: 'Analytics',
          icon: BarChart3,
          section: 'intelligence',
          path: '/analytics'
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
          section: 'settings',
          path: '/settings'
        }
      ];
    }

    // Candidate role
    return [
      ...commonItems,
      {
        id: 'jobs',
        label: 'Job Matches',
        icon: Briefcase,
        section: 'main',
        path: '/jobs',
        badge: '24'
      },
      {
        id: 'applications',
        label: 'Applications',
        icon: FileText,
        section: 'main',
        path: '/applications',
        badge: '7'
      },
      {
        id: 'skills',
        label: 'Skills',
        icon: Target,
        section: 'main',
        path: '/skills'
      },
      {
        id: 'ai-insights',
        label: 'AI Career Insights',
        icon: Sparkles,
        section: 'intelligence',
        path: '/ai-insights',
        highlight: true
      },
      {
        id: 'assessments',
        label: 'Assessments',
        icon: Award,
        section: 'intelligence',
        path: '/assessments'
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
        section: 'settings',
        path: '/settings'
      }
    ];
  };

  const navigationItems = getNavigationItems();

  const sections = [
    { id: 'main', label: 'Main' },
    { id: 'users', label: 'Users' },
    { id: 'intelligence', label: 'Intelligence' },
    { id: 'settings', label: 'Settings' }
  ];

  return (
    <aside
      className={`
        bg-white border-r border-neutral-200 h-screen flex flex-col transition-all duration-300
        ${isCollapsed ? 'w-20' : 'w-64'}
      `}
    >
      {/* Logo & Brand */}
      <div className="h-16 border-b border-neutral-200 flex items-center justify-between px-4">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold text-neutral-900 text-sm">CareerAI</h1>
              <p className="text-xs text-neutral-500 capitalize">{userRole}</p>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-6">
          {sections.map(section => {
            const sectionItems = navigationItems.filter(item => item.section === section.id);
            if (sectionItems.length === 0) return null;

            return (
              <div key={section.id}>
                {!isCollapsed && (
                  <div className="px-3 mb-2">
                    <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {section.label}
                    </span>
                  </div>
                )}
                <div className="space-y-1">
                  {sectionItems.map(item => (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      className={({ isActive }) => `
                        w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                        ${isActive
                          ? item.highlight
                            ? 'bg-gradient-to-r from-primary-50 to-ai-50 text-primary-700 border border-primary-200'
                            : 'bg-primary-50 text-primary-700'
                          : 'text-neutral-700 hover:bg-neutral-100'
                        }
                        ${isCollapsed ? 'justify-center' : ''}
                      `}
                      title={isCollapsed ? item.label : undefined}
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon className={`w-5 h-5 flex-shrink-0 ${item.highlight && isActive ? 'text-ai-600' : ''}`} />
                          {!isCollapsed && (
                            <>
                              <span className="flex-1 text-left">{item.label}</span>
                              {item.badge && (
                                <span className={`
                                  text-xs px-2 py-0.5 rounded-full font-medium
                                  ${isActive
                                    ? 'bg-primary-200 text-primary-700'
                                    : 'bg-neutral-200 text-neutral-600'
                                  }
                                `}>
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </nav>

      {/* Help & Collapse */}
      <div className="border-t border-neutral-200 p-3 space-y-1">
        {/* Prototype-only: navigate to candidate experience */}
        <button
          onClick={() => navigate('/candidate')}
          title={isCollapsed ? 'Candidate Experience ↗' : undefined}
          className={`
            w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors
            bg-gradient-to-r from-primary-50 to-ai-50 text-primary-700 hover:from-primary-100 hover:to-ai-100 border border-primary-200
            ${isCollapsed ? 'justify-center' : ''}
          `}
        >
          <ExternalLink className="w-4 h-4 flex-shrink-0 text-primary-600" />
          {!isCollapsed && <span className="flex-1 text-left">Candidate Experience ↗</span>}
        </button>

        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100 transition-colors
            ${isCollapsed ? 'justify-center' : ''}
          `}
          title={isCollapsed ? 'Help & Support' : undefined}
        >
          <HelpCircle className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="flex-1 text-left">Help & Support</span>}
        </button>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeft className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-left">Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
