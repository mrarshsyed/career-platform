import { Search, Filter, X } from 'lucide-react';
import { useState } from 'react';

export interface FilterState {
  plan: string[];
  status: string[];
}

interface TenantFiltersProps {
  onSearchChange: (query: string) => void;
  onFilterChange: (filters: FilterState) => void;
}

export function TenantFilters({ onSearchChange, onFilterChange }: TenantFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({ plan: [], status: [] });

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

  const clearFilters = () => {
    setFilters({ plan: [], status: [] });
    onFilterChange({ plan: [], status: [] });
  };

  const activeFilterCount = filters.plan.length + filters.status.length;

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4">
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search tenants by name, domain, or plan..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`
            flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors
            ${showFilters ? 'bg-primary-100 text-primary-700' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}
          `}
        >
          <Filter className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 bg-primary-600 text-white rounded-full text-xs font-semibold">
              {activeFilterCount}
            </span>
          )}
        </button>

        {activeFilterCount > 0 && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg font-medium text-sm transition-colors"
          >
            <X className="w-4 h-4" />
            Clear
          </button>
        )}
      </div>

      {/* Filter Options */}
      {showFilters && (
        <div className="mt-4 pt-4 border-t border-neutral-200 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Plan Filters */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Subscription Plan</p>
            <div className="space-y-2">
              {['starter', 'professional', 'enterprise', 'trial'].map(plan => (
                <label key={plan} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.plan.includes(plan)}
                    onChange={() => toggleFilter('plan', plan)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700 capitalize">{plan}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Status Filters */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Status</p>
            <div className="space-y-2">
              {['active', 'trial', 'suspended', 'inactive'].map(status => (
                <label key={status} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.status.includes(status)}
                    onChange={() => toggleFilter('status', status)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700 capitalize">{status}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
