import { useState } from 'react';
import { Users, Download, LayoutGrid, LayoutList, Sparkles, TrendingUp, Award, Target, UserPlus, Upload, FileSpreadsheet, GitCompare } from 'lucide-react';
import { CandidateCard } from '../components/candidates/CandidateCard';
import { CandidateFilters, CandidateFilterState } from '../components/candidates/CandidateFilters';
import { CandidateDetailPanel } from '../components/candidates/CandidateDetailPanel';
import { AddCandidateModal } from '../components/candidates/AddCandidateModal';
import { BulkActionsBar } from '../components/candidates/BulkActionsBar';
import { SavedFilters } from '../components/candidates/SavedFilters';
import { AIProductivityPanel } from '../components/candidates/AIProductivityPanel';
import { CandidateComparison } from '../components/candidates/CandidateComparison';

export function Candidates() {
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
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

  // Sample candidates data
  const allCandidates = [
    {
      id: '1',
      name: 'Sarah Chen',
      email: 'sarah.chen@email.com',
      avatar: undefined,
      location: 'San Francisco, CA',
      currentRole: 'Senior Frontend Engineer',
      currentCompany: 'Tech Corp',
      experience: '7 years',
      aiScore: 94,
      profileStrength: 92,
      skillScore: 9.2,
      iqScore: 132,
      verified: true,
      careerLevel: 'Senior',
      topSkills: ['React', 'TypeScript', 'Figma', 'Product Design', 'User Research'],
      matchReadiness: 96,
      availability: 'Immediate',
      hasResume: true,
      lastActive: '2 hours ago',
      source: 'LinkedIn',
      recruiterOwner: 'John Doe'
    },
    {
      id: '2',
      name: 'Michael Rodriguez',
      email: 'michael.r@email.com',
      avatar: undefined,
      location: 'Austin, TX',
      currentRole: 'Full Stack Developer',
      currentCompany: 'StartupXYZ',
      experience: '5 years',
      aiScore: 87,
      profileStrength: 85,
      skillScore: 8.5,
      iqScore: 125,
      verified: true,
      careerLevel: 'Mid Level',
      topSkills: ['Node.js', 'React', 'PostgreSQL', 'AWS', 'Docker'],
      matchReadiness: 88,
      availability: '2 weeks',
      hasResume: true,
      lastActive: '1 day ago',
      source: 'Referral',
      recruiterOwner: 'Jane Smith'
    },
    {
      id: '3',
      name: 'Emma Wilson',
      email: 'emma.wilson@email.com',
      avatar: undefined,
      location: 'New York, NY',
      currentRole: 'Product Designer',
      currentCompany: 'Design Co',
      experience: '6 years',
      aiScore: 91,
      profileStrength: 88,
      skillScore: 9.0,
      iqScore: 128,
      verified: true,
      careerLevel: 'Senior',
      topSkills: ['Figma', 'UX Research', 'Prototyping', 'Design Systems', 'User Testing'],
      matchReadiness: 93,
      availability: 'Immediate',
      hasResume: true,
      lastActive: '5 hours ago',
      source: 'Job Board',
      recruiterOwner: 'John Doe'
    },
    {
      id: '4',
      name: 'James Martinez',
      email: 'james@email.com',
      avatar: undefined,
      location: 'Remote',
      currentRole: 'ML Engineer',
      currentCompany: 'AI Labs',
      experience: '4 years',
      aiScore: 88,
      profileStrength: 78,
      skillScore: 8.8,
      iqScore: 135,
      verified: false,
      careerLevel: 'Mid Level',
      topSkills: ['Python', 'TensorFlow', 'PyTorch', 'Data Science', 'MLOps'],
      matchReadiness: 84,
      availability: '1 month',
      hasResume: true,
      lastActive: '3 days ago',
      source: 'Direct',
      recruiterOwner: 'Jane Smith'
    },
    {
      id: '5',
      name: 'Lisa Anderson',
      email: 'lisa.a@email.com',
      avatar: undefined,
      location: 'Seattle, WA',
      currentRole: 'Staff Engineer',
      currentCompany: 'Cloud Systems Inc',
      experience: '10 years',
      aiScore: 96,
      profileStrength: 95,
      skillScore: 9.5,
      iqScore: 138,
      verified: true,
      careerLevel: 'Lead',
      topSkills: ['System Design', 'Kubernetes', 'Microservices', 'Go', 'Distributed Systems'],
      matchReadiness: 98,
      availability: '2 weeks',
      hasResume: true,
      lastActive: '30 minutes ago',
      source: 'LinkedIn',
      recruiterOwner: 'John Doe'
    },
    {
      id: '6',
      name: 'David Kim',
      email: 'david.kim@email.com',
      avatar: undefined,
      location: 'Los Angeles, CA',
      currentRole: 'DevOps Engineer',
      currentCompany: 'DevOps Co',
      experience: '5 years',
      aiScore: 82,
      profileStrength: 80,
      skillScore: 8.2,
      iqScore: 120,
      verified: true,
      careerLevel: 'Mid Level',
      topSkills: ['AWS', 'Terraform', 'CI/CD', 'Docker', 'Kubernetes'],
      matchReadiness: 85,
      availability: 'Immediate',
      hasResume: true,
      lastActive: '1 day ago',
      source: 'Referral',
      recruiterOwner: 'Jane Smith'
    },
    {
      id: '7',
      name: 'Sophia Taylor',
      email: 'sophia.t@email.com',
      avatar: undefined,
      location: 'Boston, MA',
      currentRole: 'Software Engineer',
      currentCompany: 'Startup Hub',
      experience: '3 years',
      aiScore: 78,
      profileStrength: 72,
      skillScore: 7.8,
      iqScore: 118,
      verified: false,
      careerLevel: 'Entry Level',
      topSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'REST APIs'],
      matchReadiness: 76,
      availability: '1 month',
      hasResume: false,
      lastActive: '1 week ago',
      source: 'Job Board',
      recruiterOwner: 'John Doe'
    },
    {
      id: '8',
      name: 'Alex Johnson',
      email: 'alex.j@email.com',
      avatar: undefined,
      location: 'Denver, CO',
      currentRole: 'Principal Engineer',
      currentCompany: 'Enterprise Tech',
      experience: '12 years',
      aiScore: 97,
      profileStrength: 96,
      skillScore: 9.7,
      iqScore: 142,
      verified: true,
      careerLevel: 'Principal',
      topSkills: ['Architecture', 'Leadership', 'Scalability', 'AWS', 'Mentorship'],
      matchReadiness: 99,
      availability: 'Not looking',
      hasResume: true,
      lastActive: 'Just now',
      source: 'LinkedIn',
      recruiterOwner: 'Jane Smith'
    }
  ];

  // Filter candidates
  const filteredCandidates = allCandidates.filter(candidate => {
    // Search filter
    const matchesSearch =
      candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (candidate.currentRole && candidate.currentRole.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (candidate.topSkills && candidate.topSkills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase())));

    if (!matchesSearch) return false;

    // Career Level filter
    if (filters.careerLevel && filters.careerLevel.length > 0 && !filters.careerLevel.includes(candidate.careerLevel)) return false;

    // AI Score filter
    if (filters.aiScore && filters.aiScore.length > 0) {
      const matchesScore = filters.aiScore.some(threshold => {
        if (threshold === 90) return candidate.aiScore >= 90;
        if (threshold === 75) return candidate.aiScore >= 75 && candidate.aiScore < 90;
        if (threshold === 60) return candidate.aiScore >= 60 && candidate.aiScore < 75;
        if (threshold === 0) return candidate.aiScore < 60;
        return false;
      });
      if (!matchesScore) return false;
    }

    // Skills filter
    if (filters.skills && filters.skills.length > 0) {
      const hasSkill = filters.skills.some(skill =>
        candidate.topSkills && candidate.topSkills.some(s => s.toLowerCase().includes(skill.toLowerCase()))
      );
      if (!hasSkill) return false;
    }

    // Verification filter
    if (filters.verified !== null && candidate.verified !== filters.verified) return false;

    // Experience filter
    if (filters.experience && filters.experience.length > 0) {
      const yearsMatch = filters.experience.some(years => {
        const candidateYears = parseInt(candidate.experience);
        if (years === 10) return candidateYears >= 10;
        if (years === 5) return candidateYears >= 5 && candidateYears < 10;
        if (years === 3) return candidateYears >= 3 && candidateYears < 5;
        if (years === 0) return candidateYears < 3;
        return false;
      });
      if (!yearsMatch) return false;
    }

    // IQ Score filter
    if (filters.iqScore && filters.iqScore.length > 0) {
      const iqMatch = filters.iqScore.some(threshold => {
        if (threshold === 140) return candidate.iqScore >= 140;
        if (threshold === 130) return candidate.iqScore >= 130 && candidate.iqScore < 140;
        if (threshold === 120) return candidate.iqScore >= 120 && candidate.iqScore < 130;
        if (threshold === 0) return candidate.iqScore < 120;
        return false;
      });
      if (!iqMatch) return false;
    }

    // Availability filter
    if (filters.availability && filters.availability.length > 0) {
      if (!filters.availability.includes(candidate.availability || '')) return false;
    }

    // Current Company filter
    if (filters.currentCompany && filters.currentCompany.length > 0) {
      if (!filters.currentCompany.includes(candidate.currentCompany || '')) return false;
    }

    // Job Match filter
    if (filters.jobMatch && filters.jobMatch.length > 0) {
      const matchScore = filters.jobMatch.some(threshold => {
        if (threshold === 90) return candidate.matchReadiness >= 90;
        if (threshold === 75) return candidate.matchReadiness >= 75 && candidate.matchReadiness < 90;
        if (threshold === 60) return candidate.matchReadiness >= 60 && candidate.matchReadiness < 75;
        if (threshold === 0) return candidate.matchReadiness < 60;
        return false;
      });
      if (!matchScore) return false;
    }

    // Recruiter filter
    if (filters.recruiter && filters.recruiter.length > 0) {
      if (!filters.recruiter.includes(candidate.recruiterOwner || '')) return false;
    }

    // Industry filter (simplified - checking against company for now)
    if (filters.industry && filters.industry.length > 0) {
      const industryMatch = filters.industry.some(industry =>
        candidate.currentCompany?.toLowerCase().includes(industry.toLowerCase())
      );
      if (!industryMatch) return false;
    }

    return true;
  });

  const toggleCandidateSelection = (id: string) => {
    setSelectedCandidates(prev =>
      prev.includes(id) ? prev.filter(cid => cid !== id) : [...prev, id]
    );
  };

  const handleBulkAction = (action: string) => {
    console.log('Bulk action:', action, 'for candidates:', selectedCandidates);
    // Handle bulk actions
    if (action === 'delete') {
      // Show confirmation dialog
    }
  };

  const handleSaveFilter = (name: string, filterData: any) => {
    console.log('Saving filter:', name, filterData);
    // Save filter to backend/state
  };

  // Calculate stats
  const avgAiScore = Math.round(allCandidates.reduce((sum, c) => sum + c.aiScore, 0) / allCandidates.length);
  const avgProfileStrength = Math.round(allCandidates.reduce((sum, c) => sum + c.profileStrength, 0) / allCandidates.length);
  const verifiedCount = allCandidates.filter(c => c.verified).length;

  const stats = [
    {
      label: 'Total Candidates',
      value: allCandidates.length.toString(),
      subtext: `${verifiedCount} verified`,
      icon: Users,
      gradient: 'from-primary-500 to-primary-600'
    },
    {
      label: 'Avg AI Score',
      value: avgAiScore.toString(),
      subtext: 'career intelligence',
      icon: Sparkles,
      gradient: 'from-ai-500 to-ai-600'
    },
    {
      label: 'Profile Quality',
      value: `${avgProfileStrength}%`,
      subtext: 'average strength',
      icon: TrendingUp,
      gradient: 'from-success-500 to-success-600'
    },
    {
      label: 'High Match Rate',
      value: allCandidates.filter(c => c.matchReadiness >= 90).length.toString(),
      subtext: '90%+ readiness',
      icon: Target,
      gradient: 'from-secondary-500 to-secondary-600'
    }
  ];

  return (
    <>
      <div className="max-w-[1800px] mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-ai-600 to-primary-600 rounded-lg">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-neutral-900">Candidate Intelligence</h1>
                <p className="text-neutral-600 mt-1">AI-powered candidate career profiles and insights</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <FileSpreadsheet className="w-4 h-4" />
                Bulk Upload
              </button>
              <button className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <Download className="w-4 h-4" />
                Export
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Add Candidate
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

        {/* Saved Filters */}
        <div className="mb-4">
          <SavedFilters
            onApplyFilter={setFilters}
            onSaveFilter={handleSaveFilter}
            currentFilters={filters}
          />
        </div>

        {/* Filters */}
        <div className="mb-6">
          <CandidateFilters
            onSearchChange={setSearchQuery}
            onFilterChange={setFilters}
          />
        </div>

        {/* AI Productivity Panel */}
        <AIProductivityPanel candidateCount={allCandidates.length} />

        {/* View Toggle & Results */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <p className="text-sm text-neutral-600">
              Showing <span className="font-semibold text-neutral-900">{filteredCandidates.length}</span> of{' '}
              <span className="font-semibold text-neutral-900">{allCandidates.length}</span> candidates
            </p>
            {selectedCandidates.length > 0 && (
              <button
                onClick={() => setShowComparison(true)}
                disabled={selectedCandidates.length < 2 || selectedCandidates.length > 4}
                className="flex items-center gap-2 px-3 py-1.5 bg-secondary-100 hover:bg-secondary-200 text-secondary-700 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <GitCompare className="w-4 h-4" />
                Compare ({selectedCandidates.length})
              </button>
            )}
          </div>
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

        {/* Candidates Grid/List */}
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-3'}>
          {filteredCandidates.map(candidate => (
            <div key={candidate.id} className="relative">
              {/* Selection Checkbox */}
              <div className="absolute top-4 left-4 z-10">
                <input
                  type="checkbox"
                  checked={selectedCandidates.includes(candidate.id)}
                  onChange={() => toggleCandidateSelection(candidate.id)}
                  className="w-5 h-5 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
              <CandidateCard
                candidate={candidate}
                onSelect={() => setSelectedCandidate(candidate)}
                onAction={(action) => {
                  if (action === 'view') setSelectedCandidate(candidate);
                  else console.log('Action:', action, candidate);
                }}
              />
            </div>
          ))}
        </div>

        {filteredCandidates.length === 0 && (
          <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
            <Users className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">No candidates found</h3>
            <p className="text-neutral-600 mb-6">Try adjusting your search or filters</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setFilters({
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
              }}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Candidate Detail Panel */}
      {selectedCandidate && (
        <CandidateDetailPanel
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}

      {/* Add Candidate Modal */}
      {showAddModal && (
        <AddCandidateModal
          onClose={() => setShowAddModal(false)}
          onCreate={(data) => {
            console.log('Creating candidate:', data);
            setShowAddModal(false);
          }}
        />
      )}

      {/* Bulk Actions Bar */}
      <BulkActionsBar
        selectedCount={selectedCandidates.length}
        onClearSelection={() => setSelectedCandidates([])}
        onBulkAction={handleBulkAction}
      />

      {/* Candidate Comparison */}
      {showComparison && selectedCandidates.length >= 2 && (
        <CandidateComparison
          candidates={allCandidates.filter(c => selectedCandidates.includes(c.id))}
          onClose={() => setShowComparison(false)}
        />
      )}
    </>
  );
}
