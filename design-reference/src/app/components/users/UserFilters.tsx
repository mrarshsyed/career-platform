import { Search, Filter, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface FilterOption {
  label: string;
  value: string;
}

interface UserFiltersProps {
  onSearchChange: (query: string) => void;
  onFilterChange: (filters: FilterState) => void;
}

export interface FilterState {
  role: string[];
  status: string[];
  company: string[];
}

export function UserFilters({ onSearchChange, onFilterChange }: UserFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    role: [],
    status: [],
    company: []
  });

  const roleOptions: FilterOption[] = [
    { label: 'Super Admin', value: 'super_admin' },
    { label: 'Tenant Admin', value: 'tenant_admin' },
    { label: 'Recruiter', value: 'recruiter' },
    { label: 'Candidate', value: 'candidate' }
  ];

  const statusOptions: FilterOption[] = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Suspended', value: 'suspended' }
  ];

  const companyOptions: FilterOption[] = [
    { label: 'Stripe', value: 'stripe' },
    { label: 'Linear', value: 'linear' },
    { label: 'Vercel', value: 'vercel' },
    { label: 'Notion', value: 'notion' }
  ];

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearchChange(value);
  };

  const toggleFilter = (category: keyof FilterState, value: string) => {
    const newFilters = { ...filters };
    const index = newFilters[category].indexOf(value);

    if (index > -1) {
      newFilters[category].splice(index, 1);
    } else {
      newFilters[category].push(value);
    }

    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const clearAllFilters = () => {
    const emptyFilters = { role: [], status: [], company: [] };
    setFilters(emptyFilters);
    onFilterChange(emptyFilters);
  };

  const activeFilterCount = filters.role.length + filters.status.length + filters.company.length;

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search users by name, email, or company..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`
            flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm border transition-all
            ${activeFilterCount > 0
              ? 'bg-primary-50 border-primary-300 text-primary-700'
              : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
            }
          `}
        >
          <Filter className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 bg-primary-600 text-white text-xs font-semibold rounded-full">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filters Pills */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-neutral-600">Active filters:</span>
          {filters.role.map(role => (
            <button
              key={role}
              onClick={() => toggleFilter('role', role)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium hover:bg-primary-200 transition-colors"
            >
              {roleOptions.find(o => o.value === role)?.label}
              <X className="w-3 h-3" />
            </button>
          ))}
          {filters.status.map(status => (
            <button
              key={status}
              onClick={() => toggleFilter('status', status)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-success-100 text-success-700 rounded-full text-sm font-medium hover:bg-success-200 transition-colors"
            >
              {statusOptions.find(o => o.value === status)?.label}
              <X className="w-3 h-3" />
            </button>
          ))}
          {filters.company.map(company => (
            <button
              key={company}
              onClick={() => toggleFilter('company', company)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-ai-100 text-ai-700 rounded-full text-sm font-medium hover:bg-ai-200 transition-colors"
            >
              {companyOptions.find(o => o.value === company)?.label}
              <X className="w-3 h-3" />
            </button>
          ))}
          <button
            onClick={clearAllFilters}
            className="text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Filter Dropdown */}
      {showFilters && (
        <div className="bg-white border border-neutral-200 rounded-lg p-4 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Role Filter */}
            <div>
              <label className="text-sm font-semibold text-neutral-900 mb-3 block">Role</label>
              <div className="space-y-2">
                {roleOptions.map(option => (
                  <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.role.includes(option.value)}
                      onChange={() => toggleFilter('role', option.value)}
                      className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-neutral-700">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="text-sm font-semibold text-neutral-900 mb-3 block">Status</label>
              <div className="space-y-2">
                {statusOptions.map(option => (
                  <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.status.includes(option.value)}
                      onChange={() => toggleFilter('status', option.value)}
                      className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-neutral-700">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Company Filter */}
            <div>
              <label className="text-sm font-semibold text-neutral-900 mb-3 block">Company</label>
              <div className="space-y-2">
                {companyOptions.map(option => (
                  <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.company.includes(option.value)}
                      onChange={() => toggleFilter('company', option.value)}
                      className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-neutral-700">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
