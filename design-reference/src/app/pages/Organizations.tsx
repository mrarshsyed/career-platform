import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Building2, Plus, Download, LayoutGrid, LayoutList, TrendingUp, Users, Briefcase, Sparkles } from 'lucide-react';
import { TenantCard } from '../components/organizations/TenantCard';
import { TenantFilters, FilterState } from '../components/organizations/TenantFilters';
import { CreateTenantModal } from '../components/organizations/CreateTenantModal';
import { allTenants as tenantData } from '../data/tenants';

export function Organizations() {
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>({ plan: [], status: [] });

  const allTenants = tenantData;

  // Filter tenants
  const filteredTenants = allTenants.filter(tenant => {
    // Search filter
    const matchesSearch =
      tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tenant.domain && tenant.domain.toLowerCase().includes(searchQuery.toLowerCase())) ||
      tenant.plan.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    // Plan filter
    if (filters.plan.length > 0 && !filters.plan.includes(tenant.plan)) return false;

    // Status filter
    if (filters.status.length > 0 && !filters.status.includes(tenant.status)) return false;

    return true;
  });

  const handleCreateTenant = (tenantData: any) => {
    console.log('Creating tenant:', tenantData);
    setShowCreateModal(false);
  };

  // Calculate stats
  const totalMRR = allTenants.reduce((sum, t) => sum + t.mrr, 0);
  const totalRecruiters = allTenants.reduce((sum, t) => sum + t.recruiterCount, 0);
  const totalJobs = allTenants.reduce((sum, t) => sum + t.jobsCount, 0);
  const totalAIUsage = allTenants.reduce((sum, t) => sum + t.aiUsage, 0);

  const stats = [
    {
      label: 'Total Revenue',
      value: `$${(totalMRR / 1000).toFixed(0)}k`,
      subtext: 'MRR',
      icon: TrendingUp,
      gradient: 'from-success-500 to-success-600'
    },
    {
      label: 'Total Tenants',
      value: allTenants.length.toString(),
      subtext: `${allTenants.filter(t => t.status === 'active').length} active`,
      icon: Building2,
      gradient: 'from-primary-500 to-primary-600'
    },
    {
      label: 'Total Recruiters',
      value: totalRecruiters.toString(),
      subtext: 'across all tenants',
      icon: Users,
      gradient: 'from-secondary-500 to-secondary-600'
    },
    {
      label: 'AI Requests',
      value: `${(totalAIUsage / 1000).toFixed(1)}k`,
      subtext: 'this month',
      icon: Sparkles,
      gradient: 'from-ai-500 to-ai-600'
    }
  ];

  return (
    <>
      <div className="max-w-[1800px] mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-neutral-900">Organizations</h1>
                <p className="text-neutral-600 mt-1">Manage tenant organizations and subscriptions</p>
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
                <Plus className="w-4 h-4" />
                Create Tenant
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={index} className="bg-white border border-neutral-200 rounded-xl p-5 relative overflow-hidden">
                  <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.gradient} opacity-10 rounded-full -mr-8 -mt-8`}></div>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-neutral-500">{stat.label}</p>
                      <Icon className="w-5 h-5 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-neutral-900">{stat.value}</p>
                    <p className="text-xs text-neutral-500 mt-1">{stat.subtext}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <TenantFilters
            onSearchChange={setSearchQuery}
            onFilterChange={setFilters}
          />
        </div>

        {/* View Toggle & Results */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-neutral-600">
            Showing <span className="font-semibold text-neutral-900">{filteredTenants.length}</span> of{' '}
            <span className="font-semibold text-neutral-900">{allTenants.length}</span> organizations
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

        {/* Tenants Grid/List */}
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-3'}>
          {filteredTenants.map(tenant => (
            <TenantCard
              key={tenant.id}
              tenant={tenant}
              onSelect={() => navigate(`/organizations/${tenant.id}`, { state: { tenant } })}
              onAction={(action) => {
                if (action === 'view') navigate(`/organizations/${tenant.id}`, { state: { tenant } });
                else console.log('Action:', action, tenant);
              }}
            />
          ))}
        </div>

        {filteredTenants.length === 0 && (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <Building2 className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">No organizations found</h3>
            <p className="text-neutral-600 mb-6">Try adjusting your search or filters</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setFilters({ plan: [], status: [] });
              }}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Create Tenant Modal */}
      {showCreateModal && (
        <CreateTenantModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTenant}
        />
      )}
    </>
  );
}
