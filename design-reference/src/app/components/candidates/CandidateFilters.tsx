import { Search, Filter, X, Sliders } from 'lucide-react';
import { useState } from 'react';

export interface CandidateFilterState {
  careerLevel: string[];
  aiScore: number[];
  skills: string[];
  verified: boolean | null;
  experience: number[];
  iqScore: number[];
  availability: string[];
  currentCompany: string[];
  jobMatch: number[];
  recruiter: string[];
  industry: string[];
}

interface CandidateFiltersProps {
  onSearchChange: (query: string) => void;
  onFilterChange: (filters: CandidateFilterState) => void;
}

export function CandidateFilters({ onSearchChange, onFilterChange }: CandidateFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<CandidateFilterState>({
    careerLevel: [],
    aiScore: [],
    skills: [],
    verified: null,
    experience: [],
    iqScore: [],
    availability: [],
    currentCompany: [],
    jobMatch: [],
    recruiter: [],
    industry: []
  });

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearchChange(value);
  };

  const toggleFilter = (category: keyof CandidateFilterState, value: any) => {
    const newFilters = { ...filters };

    if (category === 'verified') {
      newFilters.verified = newFilters.verified === value ? null : value;
    } else if (Array.isArray(newFilters[category])) {
      const arr = newFilters[category] as any[];
      const index = arr.indexOf(value);
      if (index > -1) {
        arr.splice(index, 1);
      } else {
        arr.push(value);
      }
    }

    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    const emptyFilters = {
      careerLevel: [],
      aiScore: [],
      skills: [],
      verified: null,
      experience: [],
      iqScore: [],
      availability: [],
      currentCompany: [],
      jobMatch: [],
      recruiter: [],
      industry: []
    };
    setFilters(emptyFilters);
    onFilterChange(emptyFilters);
  };

  const activeFilterCount =
    filters.careerLevel.length +
    filters.aiScore.length +
    filters.skills.length +
    filters.experience.length +
    filters.iqScore.length +
    filters.availability.length +
    filters.currentCompany.length +
    filters.jobMatch.length +
    filters.recruiter.length +
    filters.industry.length +
    (filters.verified !== null ? 1 : 0);

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4">
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search candidates by name, skills, or location..."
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
          <Sliders className="w-4 h-4" />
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
        <div className="mt-4 pt-4 border-t border-neutral-200 grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Career Level */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Career Level</p>
            <div className="space-y-2">
              {['Entry Level', 'Mid Level', 'Senior', 'Lead', 'Principal', 'Executive'].map(level => (
                <label key={level} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.careerLevel.includes(level)}
                    onChange={() => toggleFilter('careerLevel', level)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{level}</span>
                </label>
              ))}
            </div>
          </div>

          {/* AI Score */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">AI Career Score</p>
            <div className="space-y-2">
              {[
                { label: 'Exceptional (90+)', value: 90 },
                { label: 'Excellent (75-89)', value: 75 },
                { label: 'Good (60-74)', value: 60 },
                { label: 'Average (< 60)', value: 0 }
              ].map(range => (
                <label key={range.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.aiScore.includes(range.value)}
                    onChange={() => toggleFilter('aiScore', range.value)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{range.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Years of Experience</p>
            <div className="space-y-2">
              {[
                { label: '0-2 years', value: 0 },
                { label: '3-5 years', value: 3 },
                { label: '6-10 years', value: 6 },
                { label: '10+ years', value: 10 }
              ].map(range => (
                <label key={range.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.experience.includes(range.value)}
                    onChange={() => toggleFilter('experience', range.value)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{range.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* IQ Score */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">IQ/Cognitive Score</p>
            <div className="space-y-2">
              {[
                { label: 'Exceptional (130+)', value: 130 },
                { label: 'High (120-129)', value: 120 },
                { label: 'Above Avg (110-119)', value: 110 },
                { label: 'Average (< 110)', value: 0 }
              ].map(range => (
                <label key={range.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.iqScore.includes(range.value)}
                    onChange={() => toggleFilter('iqScore', range.value)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{range.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Availability */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Availability</p>
            <div className="space-y-2">
              {['Immediate', '2 weeks', '1 month', 'Not looking'].map(avail => (
                <label key={avail} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.availability.includes(avail)}
                    onChange={() => toggleFilter('availability', avail)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{avail}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Job Match % */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Job Match Readiness</p>
            <div className="space-y-2">
              {[
                { label: 'Excellent (90%+)', value: 90 },
                { label: 'Good (75-89%)', value: 75 },
                { label: 'Fair (60-74%)', value: 60 }
              ].map(range => (
                <label key={range.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.jobMatch.includes(range.value)}
                    onChange={() => toggleFilter('jobMatch', range.value)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{range.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Industry */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Industry</p>
            <div className="space-y-2">
              {['Technology', 'Finance', 'Healthcare', 'E-commerce', 'Enterprise'].map(industry => (
                <label key={industry} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.industry.includes(industry)}
                    onChange={() => toggleFilter('industry', industry)}
                    className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-neutral-700">{industry}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Verification */}
          <div>
            <p className="text-sm font-semibold text-neutral-900 mb-3">Verification Status</p>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.verified === true}
                  onChange={() => toggleFilter('verified', true)}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-neutral-700">Verified Only</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.verified === false}
                  onChange={() => toggleFilter('verified', false)}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-neutral-700">Unverified Only</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
