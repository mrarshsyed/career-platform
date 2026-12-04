# Routing Guide - AI Career Intelligence Platform

## Overview

The application uses **React Router v7** for client-side routing with a centralized layout system.

---

## Architecture

```
App.tsx (BrowserRouter)
  └── DashboardLayout (Sidebar + TopNav)
      └── Outlet (Page Content)
```

---

## Available Routes

### Main Navigation

| Route | Component | Description | Sidebar Menu |
|-------|-----------|-------------|--------------|
| `/` | Redirect | Redirects to `/dashboard` | - |
| `/dashboard` | SuperAdminDashboard | Main admin dashboard | Dashboard |
| `/users` | UserManagement | Admin user management | Admin Users |
| `/roles` | RolesPermissions | Roles & permissions RBAC | Roles & Permissions |
| `/activity` | ActivityLogs | Activity audit logs | Activity Logs |
| `/organizations` | Organizations | Tenant organizations & subscriptions | Organizations |
| `/candidates` | Candidates | AI-powered candidate intelligence | Candidates |
| `/recruiters` | Coming Soon | Recruiters management | Recruiters |
| `/jobs` | Coming Soon | Jobs management | Jobs |
| `/ai-insights` | Coming Soon | AI insights dashboard | AI Insights |
| `/analytics` | Coming Soon | Analytics dashboard | Analytics |
| `/assessments` | Coming Soon | Assessments management | Assessments |
| `/reports` | Coming Soon | Reports & exports | Reports |
| `/settings` | Coming Soon | Platform settings | Settings |

---

## File Structure

```
src/app/
├── App.tsx                          # Main router configuration
├── hooks/
│   └── useBreadcrumbs.ts           # Dynamic breadcrumb generation
├── components/
│   ├── layouts/
│   │   └── DashboardLayout.tsx     # Main layout wrapper
│   ├── Sidebar.tsx                 # Navigation sidebar (uses NavLink)
│   ├── TopNav.tsx                  # Top navigation bar
│   ├── organizations/              # Organization components
│   │   ├── TenantCard.tsx
│   │   ├── TenantFilters.tsx
│   │   ├── TenantDetailPanel.tsx
│   │   └── CreateTenantModal.tsx
│   └── candidates/                 # Candidate components
│       ├── CandidateCard.tsx
│       ├── CandidateFilters.tsx
│       └── CandidateDetailPanel.tsx
└── pages/
    ├── SuperAdminDashboard.tsx     # Dashboard page
    ├── UserManagement.tsx          # Admin users page
    ├── RolesPermissions.tsx        # Roles page
    ├── ActivityLogs.tsx            # Activity page
    ├── Organizations.tsx           # Organizations page
    └── Candidates.tsx              # Candidates page
```

---

## How Routing Works

### 1. **App.tsx** - Route Configuration

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<DashboardLayout />}>
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard" element={<SuperAdminDashboard />} />
      <Route path="users" element={<UserManagement />} />
      {/* ... more routes */}
    </Route>
  </Routes>
</BrowserRouter>
```

### 2. **DashboardLayout** - Shared Layout

All pages share the same layout:
- Left: Sidebar navigation
- Top: TopNav with breadcrumbs
- Center: Page content (via `<Outlet />`)

```tsx
export function DashboardLayout() {
  const breadcrumbs = useBreadcrumbs();
  
  return (
    <div className="h-screen flex">
      <Sidebar userRole="admin" />
      <div className="flex-1 flex flex-col">
        <TopNav breadcrumbs={breadcrumbs} {...props} />
        <main className="flex-1 overflow-y-auto">
          <Outlet /> {/* Page content renders here */}
        </main>
      </div>
    </div>
  );
}
```

### 3. **Sidebar** - Active Navigation

Uses `NavLink` from React Router for automatic active states:

```tsx
<NavLink
  to="/users"
  className={({ isActive }) => `
    ${isActive ? 'bg-primary-50 text-primary-700' : 'text-neutral-700'}
  `}
>
  User Management
</NavLink>
```

### 4. **Breadcrumbs** - Dynamic Navigation Path

`useBreadcrumbs` hook generates breadcrumbs based on current route:

```tsx
const breadcrumbMap = {
  '/dashboard': [{ label: 'Dashboard' }],
  '/users': [
    { label: 'Admin', href: '/dashboard' },
    { label: 'Admin Users' }
  ],
  '/organizations': [
    { label: 'Admin', href: '/dashboard' },
    { label: 'Organizations' }
  ],
  '/candidates': [
    { label: 'Admin', href: '/dashboard' },
    { label: 'Candidate Intelligence' }
  ],
  // ...
};
```

---

## Page Component Structure

Each page component should **NOT** include:
- `<Sidebar />` - Already in layout
- `<TopNav />` - Already in layout
- Outer `<div className="h-screen flex">` - Already in layout

Each page should **ONLY** return:
- Content container with padding
- Page-specific content

### ✅ Correct Page Structure

```tsx
export function MyPage() {
  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Page Title</h1>
        <p className="text-neutral-600">Description</p>
      </div>

      {/* Page Content */}
      <section>
        {/* Your content here */}
      </section>
    </div>
  );
}
```

### ❌ Incorrect Page Structure

```tsx
export function MyPage() {
  return (
    <div className="h-screen flex bg-neutral-50">
      <Sidebar /> {/* DON'T - Already in layout */}
      <div className="flex-1 flex flex-col">
        <TopNav /> {/* DON'T - Already in layout */}
        <main className="flex-1 overflow-y-auto">
          {/* Content */}
        </main>
      </div>
    </div>
  );
}
```

---

## Adding New Routes

### Step 1: Create the page component

```tsx
// src/app/pages/MyNewPage.tsx
export function MyNewPage() {
  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold">My New Page</h1>
      {/* Content */}
    </div>
  );
}
```

### Step 2: Add route to App.tsx

```tsx
import { MyNewPage } from './pages/MyNewPage';

<Route path="my-new-page" element={<MyNewPage />} />
```

### Step 3: Add sidebar navigation item

Update `Sidebar.tsx` navigation items:

```tsx
{
  id: 'my-new-page',
  label: 'My New Page',
  icon: IconName,
  section: 'main', // or 'intelligence' or 'settings'
  path: '/my-new-page'
}
```

### Step 4: Add breadcrumb mapping

Update `useBreadcrumbs.ts`:

```tsx
'/my-new-page': [
  { label: 'Section', href: '/dashboard' },
  { label: 'My New Page' }
],
```

---

## Navigation Methods

### Programmatic Navigation

```tsx
import { useNavigate } from 'react-router';

function MyComponent() {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/users');
  };

  return <button onClick={handleClick}>Go to Users</button>;
}
```

### Link Navigation

```tsx
import { Link } from 'react-router';

function MyComponent() {
  return <Link to="/users">Go to Users</Link>;
}
```

### NavLink (with active state)

```tsx
import { NavLink } from 'react-router';

function MyComponent() {
  return (
    <NavLink
      to="/users"
      className={({ isActive }) => isActive ? 'active' : ''}
    >
      Users
    </NavLink>
  );
}
```

---

## Best Practices

1. **Use NavLink for navigation menus** - Automatic active states
2. **Use Link for regular links** - Simple navigation
3. **Use useNavigate for programmatic navigation** - Button clicks, form submissions
4. **Keep pages simple** - Don't include layout components
5. **Use absolute paths** - `/users` instead of `users`
6. **Update breadcrumbs** - Add mapping when creating new routes
7. **Add sidebar items** - Make routes discoverable in navigation

---

## Future Enhancements

- [ ] Route guards for authentication
- [ ] Role-based route access
- [ ] Lazy loading for pages
- [ ] Nested routes for detail views
- [ ] Query parameters for filters
- [ ] Route transitions/animations

---

## Troubleshooting

**Issue**: Sidebar not showing active state
- **Fix**: Make sure you're using `NavLink` with the correct `to` prop matching the route path

**Issue**: Breadcrumbs not updating
- **Fix**: Add the route path to `useBreadcrumbs.ts` breadcrumbMap

**Issue**: Page shows duplicate sidebar/topnav
- **Fix**: Remove `<Sidebar />` and `<TopNav />` from page component. They're in `DashboardLayout`

**Issue**: Navigation doesn't work
- **Fix**: Make sure you're using `Link` or `NavLink` from `react-router`, not `<a href>`

---

**Version**: 1.0.0  
**Last Updated**: May 2026  
**React Router Version**: 7.13.0
