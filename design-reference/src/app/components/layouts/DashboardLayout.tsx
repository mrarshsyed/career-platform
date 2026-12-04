import { Outlet } from 'react-router';
import { Sidebar } from '../Sidebar';
import { TopNav } from '../TopNav';
import { useBreadcrumbs } from '../../hooks/useBreadcrumbs';

export function DashboardLayout() {
  const breadcrumbs = useBreadcrumbs();

  return (
    <div className="h-screen flex bg-neutral-50">
      <Sidebar userRole="admin" />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNav
          breadcrumbs={breadcrumbs}
          workspaceName="Platform Admin"
          userName="Admin User"
          userEmail="admin@careerai.com"
          notificationCount={3}
        />

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
