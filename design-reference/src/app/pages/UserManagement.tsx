import { useState } from 'react';
import { Users, UserPlus, Download, LayoutGrid, LayoutList } from 'lucide-react';
import { UserCard } from '../components/users/UserCard';
import { UserFilters, FilterState } from '../components/users/UserFilters';
import { UserDetailPanel } from '../components/users/UserDetailPanel';
import { CreateUserModal } from '../components/users/CreateUserModal';

export function UserManagement() {
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>({ role: [], status: [], company: [] });

  // Sample admin users data
  const allUsers = [
    {
      id: '1',
      name: 'Admin User',
      email: 'admin@careerai.com',
      role: 'super_admin' as const,
      status: 'active' as const,
      lastActive: 'Just now',
      phone: '+1 (555) 100-0001',
      location: 'San Francisco, CA',
      joinedDate: 'Oct 1, 2025'
    },
    {
      id: '2',
      name: 'Emma Wilson',
      email: 'emma.wilson@vercel.com',
      role: 'tenant_admin' as const,
      status: 'active' as const,
      company: 'Vercel',
      lastActive: '30 minutes ago',
      phone: '+1 (555) 345-6789',
      location: 'New York, NY',
      joinedDate: 'Dec 20, 2025'
    },
    {
      id: '3',
      name: 'Michael Rodriguez',
      email: 'michael@linear.app',
      role: 'tenant_admin' as const,
      status: 'active' as const,
      company: 'Linear',
      lastActive: '1 hour ago',
      phone: '+1 (555) 234-5678',
      location: 'Remote',
      joinedDate: 'Feb 3, 2026'
    },
    {
      id: '4',
      name: 'Sarah Chen',
      email: 'sarah.chen@stripe.com',
      role: 'tenant_admin' as const,
      status: 'active' as const,
      company: 'Stripe',
      lastActive: '2 minutes ago',
      phone: '+1 (555) 123-4567',
      location: 'San Francisco, CA',
      joinedDate: 'Jan 15, 2026'
    },
    {
      id: '5',
      name: 'James Martinez',
      email: 'james@notion.so',
      role: 'tenant_admin' as const,
      status: 'active' as const,
      company: 'Notion',
      lastActive: '5 hours ago',
      phone: '+1 (555) 456-7890',
      location: 'Austin, TX',
      joinedDate: 'Mar 8, 2026'
    },
    {
      id: '6',
      name: 'Platform Admin',
      email: 'platform.admin@careerai.com',
      role: 'super_admin' as const,
      status: 'active' as const,
      lastActive: '1 day ago',
      phone: '+1 (555) 100-0002',
      location: 'Remote',
      joinedDate: 'Oct 15, 2025'
    },
    {
      id: '7',
      name: 'Support Admin',
      email: 'support@careerai.com',
      role: 'super_admin' as const,
      status: 'inactive' as const,
      lastActive: '1 week ago',
      phone: '+1 (555) 100-0003',
      location: 'Austin, TX',
      joinedDate: 'Nov 1, 2025'
    }
  ];

  // Filter users based on search and filters
  const filteredUsers = allUsers.filter(user => {
    // Search filter
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.company && user.company.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    // Role filter
    if (filters.role.length > 0 && !filters.role.includes(user.role)) return false;

    // Status filter
    if (filters.status.length > 0 && !filters.status.includes(user.status)) return false;

    // Company filter
    if (filters.company.length > 0 && user.company && !filters.company.includes(user.company.toLowerCase())) return false;

    return true;
  });

  const handleCreateUser = (userData: any) => {
    console.log('Creating user:', userData);
    // Handle user creation
  };

  const stats = [
    { label: 'Total Admins', value: allUsers.length.toLocaleString(), change: '+2' },
    { label: 'Active Admins', value: allUsers.filter(u => u.status === 'active').length.toLocaleString(), change: '+1' },
    { label: 'Super Admins', value: allUsers.filter(u => u.role === 'super_admin').length.toLocaleString(), change: '—' },
    { label: 'Tenant Admins', value: allUsers.filter(u => u.role === 'tenant_admin').length.toLocaleString(), change: '+2' }
  ];

  return (
    <>
      <div className="max-w-[1800px] mx-auto px-6 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-neutral-900">Admin User Management</h1>
                    <p className="text-neutral-600 mt-1">Manage platform administrators and permissions</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    Create User
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, index) => (
                  <div key={index} className="bg-white border border-neutral-200 rounded-xl p-5">
                    <p className="text-sm text-neutral-500 mb-1">{stat.label}</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-bold text-neutral-900">{stat.value}</p>
                      <span className="text-sm font-medium text-success-600">{stat.change}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Filters */}
            <div className="mb-6">
              <UserFilters
                onSearchChange={setSearchQuery}
                onFilterChange={setFilters}
              />
            </div>

            {/* View Toggle & Results */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-neutral-600">
                Showing <span className="font-semibold text-neutral-900">{filteredUsers.length}</span> of{' '}
                <span className="font-semibold text-neutral-900">{allUsers.length}</span> users
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <LayoutList className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Users Grid/List */}
            <div className={viewMode === 'grid' ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-3'}>
              {filteredUsers.map(user => (
                <UserCard
                  key={user.id}
                  user={user}
                  onSelect={() => setSelectedUser(user)}
                  onAction={(action) => console.log('Action:', action, user)}
                />
              ))}
            </div>

            {filteredUsers.length === 0 && (
              <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
                <Users className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-neutral-900 mb-2">No users found</h3>
                <p className="text-neutral-600 mb-6">Try adjusting your search or filters</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilters({ role: [], status: [], company: [] });
                  }}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>

      {/* User Detail Panel */}
      {selectedUser && (
        <UserDetailPanel
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}

      {/* Create User Modal */}
      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateUser}
        />
      )}
    </>
  );
}
