import { useState } from 'react';
import { Shield, Plus, Edit, Trash2, Check } from 'lucide-react';

interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: string[];
  color: string;
}

export function RolesPermissions() {
  const [selectedRole, setSelectedRole] = useState<string | null>('super_admin');

  const permissions: Permission[] = [
    // User Management
    { id: 'users_view', name: 'View Users', description: 'View all platform users', category: 'User Management' },
    { id: 'users_create', name: 'Create Users', description: 'Add new users to the platform', category: 'User Management' },
    { id: 'users_edit', name: 'Edit Users', description: 'Modify user information', category: 'User Management' },
    { id: 'users_delete', name: 'Delete Users', description: 'Remove users from platform', category: 'User Management' },

    // Jobs
    { id: 'jobs_view', name: 'View Jobs', description: 'View all job listings', category: 'Jobs' },
    { id: 'jobs_create', name: 'Create Jobs', description: 'Post new job listings', category: 'Jobs' },
    { id: 'jobs_edit', name: 'Edit Jobs', description: 'Modify job listings', category: 'Jobs' },
    { id: 'jobs_delete', name: 'Delete Jobs', description: 'Remove job listings', category: 'Jobs' },

    // Candidates
    { id: 'candidates_view', name: 'View Candidates', description: 'View candidate profiles', category: 'Candidates' },
    { id: 'candidates_contact', name: 'Contact Candidates', description: 'Message candidates', category: 'Candidates' },
    { id: 'candidates_export', name: 'Export Candidates', description: 'Export candidate data', category: 'Candidates' },

    // AI Features
    { id: 'ai_matching', name: 'AI Matching', description: 'Use AI job matching', category: 'AI Features' },
    { id: 'ai_resume_parse', name: 'AI Resume Parse', description: 'Use AI resume parsing', category: 'AI Features' },
    { id: 'ai_auto_apply', name: 'AI Auto Apply', description: 'Use AI auto apply feature', category: 'AI Features' },

    // Analytics
    { id: 'analytics_view', name: 'View Analytics', description: 'View platform analytics', category: 'Analytics' },
    { id: 'analytics_export', name: 'Export Analytics', description: 'Export analytics data', category: 'Analytics' },

    // Billing
    { id: 'billing_view', name: 'View Billing', description: 'View billing information', category: 'Billing' },
    { id: 'billing_manage', name: 'Manage Billing', description: 'Manage subscriptions', category: 'Billing' },

    // Settings
    { id: 'settings_view', name: 'View Settings', description: 'View system settings', category: 'Settings' },
    { id: 'settings_edit', name: 'Edit Settings', description: 'Modify system settings', category: 'Settings' }
  ];

  const roles: Role[] = [
    {
      id: 'super_admin',
      name: 'Super Admin',
      description: 'Full system access with all permissions',
      userCount: 3,
      color: 'primary',
      permissions: permissions.map(p => p.id)
    },
    {
      id: 'tenant_admin',
      name: 'Tenant Admin',
      description: 'Full access within company workspace',
      userCount: 24,
      color: 'secondary',
      permissions: [
        'users_view', 'users_create', 'users_edit',
        'jobs_view', 'jobs_create', 'jobs_edit', 'jobs_delete',
        'candidates_view', 'candidates_contact', 'candidates_export',
        'ai_matching', 'ai_resume_parse',
        'analytics_view', 'analytics_export',
        'billing_view', 'billing_manage',
        'settings_view'
      ]
    },
    {
      id: 'recruiter',
      name: 'Recruiter',
      description: 'Post jobs and manage candidates',
      userCount: 156,
      color: 'ai',
      permissions: [
        'jobs_view', 'jobs_create', 'jobs_edit',
        'candidates_view', 'candidates_contact',
        'ai_matching', 'ai_resume_parse',
        'analytics_view'
      ]
    },
    {
      id: 'candidate',
      name: 'Candidate',
      description: 'Job seeker with limited access',
      userCount: 8472,
      color: 'neutral',
      permissions: [
        'jobs_view',
        'ai_matching',
        'ai_auto_apply'
      ]
    }
  ];

  const selectedRoleData = roles.find(r => r.id === selectedRole);

  const permissionsByCategory = permissions.reduce((acc, permission) => {
    if (!acc[permission.category]) {
      acc[permission.category] = [];
    }
    acc[permission.category].push(permission);
    return acc;
  }, {} as Record<string, Permission[]>);

  const hasPermission = (permissionId: string) => {
    return selectedRoleData?.permissions.includes(permissionId) || false;
  };

  const colorClasses = {
    primary: 'bg-primary-50 text-primary-700 border-primary-200',
    secondary: 'bg-secondary-50 text-secondary-700 border-secondary-200',
    ai: 'bg-ai-50 text-ai-700 border-ai-200',
    neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200'
  };

  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg">
                    <Shield className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-neutral-900">Roles & Permissions</h1>
                    <p className="text-neutral-600 mt-1">Manage user roles and access control</p>
                  </div>
                </div>
                <button className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
                  <Plus className="w-4 h-4" />
                  Create Role
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Roles List */}
              <div className="lg:col-span-1">
                <div className="bg-white border border-neutral-200 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-neutral-900 mb-4">Roles</h3>
                  <div className="space-y-2">
                    {roles.map((role) => (
                      <button
                        key={role.id}
                        onClick={() => setSelectedRole(role.id)}
                        className={`
                          w-full text-left p-3 rounded-lg transition-all
                          ${selectedRole === role.id
                            ? 'bg-primary-50 border border-primary-200'
                            : 'hover:bg-neutral-50 border border-transparent'
                          }
                        `}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Shield className={`w-4 h-4 ${selectedRole === role.id ? 'text-primary-600' : 'text-neutral-500'}`} />
                          <span className={`font-medium text-sm ${selectedRole === role.id ? 'text-primary-900' : 'text-neutral-900'}`}>
                            {role.name}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 mb-2">{role.description}</p>
                        <span className="text-xs font-medium text-neutral-500">{role.userCount.toLocaleString()} users</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Permissions Matrix */}
              <div className="lg:col-span-3">
                {selectedRoleData && (
                  <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                    {/* Role Header */}
                    <div className={`p-6 border-b border-neutral-200 ${colorClasses[selectedRoleData.color as keyof typeof colorClasses]}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-xl font-bold text-neutral-900 mb-1">{selectedRoleData.name}</h2>
                          <p className="text-sm text-neutral-700">{selectedRoleData.description}</p>
                          <div className="flex items-center gap-4 mt-3">
                            <span className="text-sm font-medium text-neutral-700">
                              {selectedRoleData.userCount.toLocaleString()} users
                            </span>
                            <span className="text-sm font-medium text-neutral-700">
                              {selectedRoleData.permissions.length} / {permissions.length} permissions
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button className="p-2 hover:bg-white/50 rounded-lg transition-colors">
                            <Edit className="w-4 h-4 text-neutral-700" />
                          </button>
                          {selectedRoleData.id !== 'super_admin' && (
                            <button className="p-2 hover:bg-white/50 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4 text-error-600" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Permissions List */}
                    <div className="p-6 space-y-6">
                      {Object.entries(permissionsByCategory).map(([category, categoryPermissions]) => (
                        <div key={category}>
                          <h3 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
                            {category}
                            <span className="text-xs font-normal text-neutral-500">
                              ({categoryPermissions.filter(p => hasPermission(p.id)).length}/{categoryPermissions.length})
                            </span>
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {categoryPermissions.map((permission) => (
                              <label
                                key={permission.id}
                                className={`
                                  flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all
                                  ${hasPermission(permission.id)
                                    ? 'border-primary-300 bg-primary-50'
                                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                                  }
                                `}
                              >
                                <div className={`
                                  flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5
                                  ${hasPermission(permission.id)
                                    ? 'bg-primary-600 border-primary-600'
                                    : 'border-neutral-300 bg-white'
                                  }
                                `}>
                                  {hasPermission(permission.id) && (
                                    <Check className="w-3 h-3 text-white" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm font-medium ${hasPermission(permission.id) ? 'text-primary-900' : 'text-neutral-900'}`}>
                                    {permission.name}
                                  </p>
                                  <p className="text-xs text-neutral-600 mt-0.5">{permission.description}</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Save Button */}
                    <div className="border-t border-neutral-200 p-6 bg-neutral-50">
                      <div className="flex items-center justify-end gap-3">
                        <button className="px-5 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                          Reset Changes
                        </button>
                        <button className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
                          Save Permissions
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
  );
}
