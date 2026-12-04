# User Management Module - Documentation

## Overview

A complete enterprise-grade user management system for an AI-powered career intelligence platform with modern SaaS design.

---

## Pages & Components

### 1. **User Management** (`/pages/UserManagement.tsx`)
Main user listing and management interface.

**Features:**
- User search with real-time filtering
- Advanced filters (Role, Status, Company)
- Grid/List view toggle
- User statistics dashboard
- Create new user flow
- User detail slide-over panel
- Bulk actions support

**User Roles:**
- Super Admin (full platform access)
- Tenant Admin (company workspace admin)
- Recruiter (job posting & candidate management)
- Candidate (job seeker)

**User Statuses:**
- Active
- Inactive
- Suspended

---

### 2. **User Detail Panel** (`/components/users/UserDetailPanel.tsx`)
Slide-over panel showing detailed user information.

**For Candidates:**
- AI Match Score (0-100)
- Skill Score (0-10)
- IQ Score
- Profile Strength (%)
- Skills badges
- Recent job applications
- AI Auto-Apply settings
- Activity timeline

**For Recruiters:**
- Jobs posted count
- Active jobs count
- Total hires
- Company association
- Recent jobs posted
- Subscription usage

**Tabs:**
- Overview - Main profile information
- Activity - User activity timeline
- Settings - Account preferences

---

### 3. **Create User Modal** (`/components/users/CreateUserModal.tsx`)
Multi-step wizard for creating new users.

**Step 1: Select Role**
- Super Admin
- Tenant Admin
- Recruiter
- Candidate

**Step 2: User Information**
- Full name
- Email address
- Phone number
- Company (for recruiters/admins)
- Location
- Temporary password

**Features:**
- Progressive disclosure
- Form validation
- Role-based field requirements
- Visual progress indicator

---

### 4. **Roles & Permissions** (`/pages/RolesPermissions.tsx`)
Complete role-based access control (RBAC) system.

**Permission Categories:**
- User Management (view, create, edit, delete)
- Jobs (view, create, edit, delete)
- Candidates (view, contact, export)
- AI Features (matching, resume parse, auto apply)
- Analytics (view, export)
- Billing (view, manage)
- Settings (view, edit)

**Default Roles:**
- **Super Admin**: All permissions
- **Tenant Admin**: Full company workspace access
- **Recruiter**: Job & candidate management
- **Candidate**: Limited job seeker access

**Features:**
- Permission matrix view
- Granular permission control
- User count per role
- Permission categories
- Visual permission checkboxes
- Bulk permission management

---

### 5. **Activity Logs** (`/pages/ActivityLogs.tsx`)
System-wide activity monitoring and audit trail.

**Activity Types:**
- Login events
- User creation
- Profile edits
- Deletions
- AI actions (auto-apply, matching, parsing)
- Data exports

**Features:**
- Filter by activity type
- Date range selection (24h, 7d, 30d, 90d)
- IP address tracking
- User attribution
- Real-time updates
- Export logs functionality
- Activity statistics

---

## Components Architecture

### Core Components

**UserCard** (`/components/users/UserCard.tsx`)
- Compact user display card
- Role and status badges
- Company association
- Last active indicator
- Quick actions menu
- Click to view details

**UserFilters** (`/components/users/UserFilters.tsx`)
- Global search
- Multi-select filters
- Active filter pills
- Clear all functionality
- Filter dropdown
- Real-time filtering

**ActivityLogsPanel** (`/components/users/ActivityLogsPanel.tsx`)
- Activity timeline
- Type-based filtering
- Date range selection
- Export functionality
- Activity statistics

---

## Design System Integration

### Colors
- **Primary (Indigo)**: Main actions, selected states
- **Secondary (Purple)**: Tenant admin role
- **AI (Cyan)**: AI features, recruiter role
- **Success (Green)**: Active status, positive actions
- **Warning (Amber)**: Pending states
- **Error (Red)**: Suspended status, delete actions
- **Neutral (Gray)**: Candidate role, inactive states

### Components
- Slide-over panels (right-side overlay)
- Modal dialogs (center overlay)
- Card-based layouts
- Soft shadows (--shadow-sm to --shadow-2xl)
- Rounded corners (--radius-md to --radius-xl)
- Gradient backgrounds for headers

### Typography
- Inter font family
- Heading hierarchy (h1-h6)
- Body text sizes (sm, md, lg)
- Font weights (400, 500, 600, 700, 800)

### Spacing
- 4px base unit system
- Consistent padding (12px-32px)
- Card spacing (20px-32px)
- Section gaps (24px-64px)

---

## Usage Examples

### Switching Between Pages

```tsx
// In App.tsx, uncomment the desired page:

// User Management (default)
import { UserManagement } from './pages/UserManagement';
export default function App() {
  return <UserManagement />;
}

// Roles & Permissions
import { RolesPermissions } from './pages/RolesPermissions';
export default function App() {
  return <RolesPermissions />;
}

// Activity Logs
import { ActivityLogs } from './pages/ActivityLogs';
export default function App() {
  return <ActivityLogs />;
}

// Super Admin Dashboard
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
export default function App() {
  return <SuperAdminDashboard />;
}
```

---

## Key Features

✅ **Search & Filter**
- Real-time search across name, email, company
- Multi-select role, status, company filters
- Active filter pills with remove option

✅ **User Details**
- Comprehensive user profiles
- Role-specific information display
- Activity timeline tracking
- Settings management

✅ **User Creation**
- Multi-step wizard
- Role-based field validation
- Temporary password generation
- Company association

✅ **Permissions Management**
- Granular permission control
- Category-based organization
- Visual permission matrix
- Role-based access control

✅ **Activity Tracking**
- Complete audit trail
- IP address logging
- User attribution
- Exportable logs

✅ **Responsive Design**
- Grid/List view toggle
- Mobile-friendly layouts
- Adaptive components
- Slide-over panels

✅ **AI-Native Features**
- AI match scores
- Skill scoring
- IQ assessments
- Auto-apply settings
- AI action logging

---

## Best Practices

1. **Always validate user input** before creating/editing users
2. **Log all administrative actions** for audit compliance
3. **Use role-based access control** to restrict sensitive operations
4. **Monitor activity logs** for suspicious behavior
5. **Export data regularly** for backup and compliance
6. **Review permissions** when modifying roles
7. **Use slide-over panels** for quick views, modals for actions

---

## Future Enhancements

- [ ] Bulk user operations (import CSV, bulk edit)
- [ ] Advanced analytics dashboard
- [ ] Email notification system
- [ ] Two-factor authentication
- [ ] Custom role creation
- [ ] Permission inheritance
- [ ] User groups/teams
- [ ] API access token management
- [ ] SSO integration
- [ ] Compliance reports

---

## Technical Stack

- **Framework**: React + TypeScript
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React
- **Charts**: Recharts
- **State**: React Hooks
- **Design**: Custom design system (Guidelines.md)

---

## Navigation Structure

```
Platform Admin
├── Super Admin Dashboard
├── User Management
│   ├── User List (grid/list view)
│   ├── User Details (slide-over)
│   ├── Create User (modal)
│   └── Bulk Actions
├── Roles & Permissions
│   ├── Role List
│   ├── Permission Matrix
│   └── Role Editor
└── Activity Logs
    ├── Activity Timeline
    ├── Filters
    └── Export Logs
```

---

## Support

For questions or issues with the user management module, refer to:
- Design system: `/Guidelines.md`
- Component documentation: Inline JSDoc comments
- Type definitions: TypeScript interfaces in each component

---

**Version**: 1.0.0  
**Last Updated**: May 2026  
**Platform**: AI Career Intelligence SaaS
