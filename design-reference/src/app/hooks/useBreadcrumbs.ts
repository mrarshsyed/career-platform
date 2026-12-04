import { useLocation } from 'react-router';

export function useBreadcrumbs() {
  const location = useLocation();
  const path = location.pathname;

  const breadcrumbMap: Record<string, { label: string; href?: string }[]> = {
    '/dashboard': [{ label: 'Dashboard' }],
    '/users': [{ label: 'Admin', href: '/dashboard' }, { label: 'Admin Users' }],
    '/roles': [{ label: 'Admin', href: '/dashboard' }, { label: 'Roles & Permissions' }],
    '/activity': [{ label: 'Admin', href: '/dashboard' }, { label: 'Activity Logs' }],
    '/organizations': [{ label: 'Admin', href: '/dashboard' }, { label: 'Organizations' }],
    '/candidates': [{ label: 'Admin', href: '/dashboard' }, { label: 'Candidate Intelligence' }],
    '/recruiters': [{ label: 'Admin', href: '/dashboard' }, { label: 'Recruiters' }],
    '/jobs': [{ label: 'Admin', href: '/dashboard' }, { label: 'Jobs' }],
    '/ai-insights': [{ label: 'Intelligence', href: '/dashboard' }, { label: 'AI Insights' }],
    '/analytics': [{ label: 'Intelligence', href: '/dashboard' }, { label: 'Analytics' }],
    '/assessments': [{ label: 'Intelligence', href: '/dashboard' }, { label: 'Assessments' }],
    '/reports': [{ label: 'Settings', href: '/dashboard' }, { label: 'Reports' }],
    '/settings': [{ label: 'Settings', href: '/dashboard' }, { label: 'Settings' }],
  };

  return breadcrumbMap[path] || [{ label: 'Dashboard', href: '/dashboard' }];
}
