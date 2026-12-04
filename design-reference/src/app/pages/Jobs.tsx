import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Briefcase, Plus, Search, Filter, LayoutGrid, LayoutList, Download,
  MoreVertical, Upload, Copy, Users, Globe, Pause, X, Archive,
  Share2, Eye, Edit2, ChevronDown, CheckSquare, Square, Minus,
  Sparkles, Clock, AlertCircle, CheckCircle, XCircle, Zap,
  MapPin, Building2, TrendingUp, SlidersHorizontal, Star
} from 'lucide-react';
import {
  allJobs, jobStatusConfig, approvalStatusConfig, publishedStatusConfig,
  type Job, type JobStatus
} from '../data/jobs';

const savedViews = ['All Jobs', 'My Jobs', 'Active & Open', 'Closing This Week', 'Pending Approval'];

const quickFilters = [
  { label: 'Department', key: 'department' },
  { label: 'Status', key: 'status' },
  { label: 'Location', key: 'location' },
  { label: 'AI Matching', key: 'ai' },
];

function StatusChip({ status }: { status: JobStatus }) {
  const cfg = jobStatusConfig[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function RowMenu({ job, onNavigate }: { job: Job; onNavigate: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const actions = [
    { icon: Eye, label: 'View Job', action: () => onNavigate(job.id) },
    { icon: Edit2, label: 'Edit', action: () => {} },
    { icon: Copy, label: 'Clone / Duplicate', action: () => {} },
    { icon: Users, label: 'Assign Team', action: () => {} },
    { divider: true },
    { icon: Globe, label: job.publishedStatus === 'published' ? 'Unpublish' : 'Publish', action: () => {} },
    { icon: Pause, label: 'Pause', action: () => {} },
    { icon: Share2, label: 'Share', action: () => {} },
    { divider: true },
    { icon: Eye, label: 'View Applicants', action: () => {} },
    { divider: true },
    { icon: Archive, label: 'Archive', action: () => {}, danger: true },
    { icon: X, label: 'Close Job', action: () => {}, danger: true },
  ];

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
      >
        <MoreVertical className="w-4 h-4 text-neutral-500" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 w-52 bg-white border border-neutral-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden">
            {actions.map((a, i) => {
              if ('divider' in a) return <div key={i} className="my-1 border-t border-neutral-100" />;
              const Icon = a.icon;
              return (
                <button
                  key={i}
                  onClick={() => { a.action(); setOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm transition-colors ${
                    a.danger ? 'text-error-600 hover:bg-error-50' : 'text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {a.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function Jobs() {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('All Jobs');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode] = useState<'list' | 'grid'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = allJobs.filter(j => {
    const q = searchQuery.toLowerCase();
    const matchSearch = !q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q) || j.jobId.toLowerCase().includes(q) || j.department.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || j.status === statusFilter;
    if (activeView === 'Active & Open') return matchSearch && j.status === 'open';
    if (activeView === 'My Jobs') return matchSearch && j.recruiter === 'Sarah Chen';
    if (activeView === 'Pending Approval') return matchSearch && j.approvalStatus === 'pending';
    if (activeView === 'Closing This Week') return matchSearch && matchStatus;
    return matchSearch && matchStatus;
  });

  const allSelected = filtered.length > 0 && filtered.every(j => selectedIds.has(j.id));
  const someSelected = filtered.some(j => selectedIds.has(j.id)) && !allSelected;
  const selectedCount = selectedIds.size;

  const toggleAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(j => j.id)));
  };
  const toggleOne = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const stats = [
    { label: 'Active Jobs', value: allJobs.filter(j => j.status === 'open').length, icon: Briefcase, color: 'text-success-600 bg-success-50', click: () => setStatusFilter('open') },
    { label: 'Drafts', value: allJobs.filter(j => j.status === 'draft').length, icon: Edit2, color: 'text-neutral-600 bg-neutral-100', click: () => setStatusFilter('draft') },
    { label: 'Pending Approval', value: allJobs.filter(j => j.approvalStatus === 'pending').length, icon: Clock, color: 'text-warning-600 bg-warning-50', click: () => {} },
    { label: 'Total Openings', value: allJobs.reduce((s, j) => s + j.openings, 0), icon: Users, color: 'text-primary-600 bg-primary-50', click: () => setStatusFilter('all') },
    { label: 'Total Applicants', value: allJobs.reduce((s, j) => s + j.applicants, 0), icon: TrendingUp, color: 'text-secondary-600 bg-secondary-50', click: () => {} },
    { label: 'AI Matching On', value: allJobs.filter(j => j.aiMatchingStatus === 'enabled').length, icon: Sparkles, color: 'text-ai-600 bg-ai-50', click: () => {} },
  ];

  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">

      {/* Page Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-lg">
            <Briefcase className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">Jobs</h1>
            <p className="text-neutral-500 mt-0.5 text-sm">Manage jobs, hiring activity and candidate intelligence.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
            <Upload className="w-4 h-4" />
            Import Job
          </button>
          <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
            <Star className="w-4 h-4" />
            Use Template
          </button>
          <button
            onClick={() => navigate('/jobs/create')}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold text-sm transition-colors shadow-sm shadow-primary-200"
          >
            <Plus className="w-4 h-4" />
            Create Job
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-6 gap-3 mb-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <button
              key={i}
              onClick={stat.click}
              className="bg-white border border-neutral-200 rounded-xl px-4 py-3.5 flex items-center gap-3 hover:shadow-md hover:border-neutral-300 transition-all text-left"
            >
              <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center flex-shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xl font-bold text-neutral-900 leading-none">{stat.value}</p>
                <p className="text-xs text-neutral-500 mt-0.5">{stat.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Saved Views */}
      <div className="flex items-center gap-1 mb-4 overflow-x-auto">
        {savedViews.map(view => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeView === view
                ? 'bg-primary-100 text-primary-700 border border-primary-200'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            {view}
          </button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by title, company, ID, department..."
            className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
          />
        </div>
        {quickFilters.map(f => (
          <button key={f.key} className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-700 hover:bg-neutral-50 transition-colors font-medium">
            {f.label}
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
          </button>
        ))}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-1.5 px-3.5 py-2.5 border rounded-lg text-sm font-medium transition-colors ${
            showFilters ? 'bg-primary-50 border-primary-300 text-primary-700' : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Advanced Filters
        </button>
        <button className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-700 hover:bg-neutral-50 transition-colors font-medium ml-auto">
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="bg-white border border-neutral-200 rounded-xl p-5 mb-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-neutral-900">Advanced Filters</h3>
            <button onClick={() => setShowFilters(false)} className="text-xs text-neutral-500 hover:text-neutral-700">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-5 gap-3">
            {['Organization', 'Business Unit', 'Department', 'Country', 'City', 'Recruiter', 'Hiring Manager', 'Job Type', 'Workplace Type', 'Staffing Type'].map(f => (
              <div key={f}>
                <label className="block text-xs font-medium text-neutral-600 mb-1">{f}</label>
                <select className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 text-neutral-700">
                  <option>All</option>
                </select>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-neutral-100">
            <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors">Apply Filters</button>
            <button className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg text-sm font-medium transition-colors">Reset</button>
            <button className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg text-sm font-medium transition-colors ml-auto">
              Save View
            </button>
          </div>
        </div>
      )}

      {/* Bulk Action Bar */}
      {selectedCount > 0 && (
        <div className="bg-primary-600 text-white rounded-xl px-5 py-3 mb-4 flex items-center gap-4 shadow-md">
          <span className="text-sm font-medium">{selectedCount} job{selectedCount > 1 ? 's' : ''} selected</span>
          <div className="flex items-center gap-2 ml-2">
            {['Publish', 'Unpublish', 'Assign Team', 'Archive', 'Export'].map(action => (
              <button key={action} className="px-3.5 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">
                {action}
              </button>
            ))}
          </div>
          <button onClick={() => setSelectedIds(new Set())} className="ml-auto p-1.5 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-neutral-500">
          Showing <span className="font-semibold text-neutral-900">{filtered.length}</span> of{' '}
          <span className="font-semibold text-neutral-900">{allJobs.length}</span> jobs
        </p>
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <span>Sort by: Newest</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Data Table */}
      {filtered.length > 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1400px]">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="w-10 px-4 py-3">
                    <button onClick={toggleAll} className="flex items-center">
                      {allSelected ? (
                        <CheckSquare className="w-4 h-4 text-primary-600" />
                      ) : someSelected ? (
                        <Minus className="w-4 h-4 text-primary-600" />
                      ) : (
                        <Square className="w-4 h-4 text-neutral-400" />
                      )}
                    </button>
                  </th>
                  {['Job ID', 'Job Title', 'Company', 'Department', 'Location', 'Openings', 'Applicants', 'Top Match', 'Hiring Team', 'Created', 'Closing', 'Status', 'Approval', 'Published', 'AI'].map(col => (
                    <th key={col} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wide whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                  <th className="w-12 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map(job => {
                  const isSelected = selectedIds.has(job.id);
                  return (
                    <tr
                      key={job.id}
                      onClick={() => navigate(`/jobs/${job.id}`, { state: { job } })}
                      className={`group hover:bg-neutral-50 transition-colors cursor-pointer ${isSelected ? 'bg-primary-50' : ''}`}
                    >
                      <td className="px-4 py-3.5" onClick={e => { e.stopPropagation(); toggleOne(job.id); }}>
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-primary-600" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-300 group-hover:text-neutral-400" />
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-mono text-neutral-400">{job.jobId}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div>
                          <p className="text-sm font-semibold text-neutral-900 hover:text-primary-700 transition-colors whitespace-nowrap">{job.title}</p>
                          <p className="text-xs text-neutral-400 mt-0.5 capitalize">{job.seniority} · {job.jobType.replace('-', ' ')}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-neutral-700 whitespace-nowrap">{job.company}</td>
                      <td className="px-4 py-3.5 text-sm text-neutral-600 whitespace-nowrap">{job.department}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1 text-sm text-neutral-600 whitespace-nowrap">
                          <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                          {job.city}
                          <span className={`ml-1 px-1.5 py-0.5 rounded text-xs font-medium ${
                            job.workplaceType === 'remote' ? 'bg-success-100 text-success-700' :
                            job.workplaceType === 'hybrid' ? 'bg-primary-100 text-primary-700' :
                            'bg-neutral-100 text-neutral-600'
                          }`}>
                            {job.workplaceType}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="text-sm font-bold text-neutral-900">{job.openings}</span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="text-sm font-bold text-neutral-900">{job.applicants}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        {job.aiMatchingStatus === 'enabled' ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-ai-700">{job.topMatchCandidates}</span>
                            <span className="text-xs text-ai-500">({job.avgMatchScore}%)</span>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs text-neutral-600">
                          <p className="font-medium">{job.recruiter}</p>
                          <p className="text-neutral-400">{job.hiringManager}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-500 whitespace-nowrap">{job.createdDate}</td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-neutral-500 whitespace-nowrap">{job.closingDate}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusChip status={job.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${approvalStatusConfig[job.approvalStatus].bg} ${approvalStatusConfig[job.approvalStatus].text}`}>
                          {approvalStatusConfig[job.approvalStatus].label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${publishedStatusConfig[job.publishedStatus].bg} ${publishedStatusConfig[job.publishedStatus].text}`}>
                          {publishedStatusConfig[job.publishedStatus].label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {job.aiMatchingStatus === 'enabled' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-ai-50 text-ai-700">
                            <Sparkles className="w-3 h-3" />
                            On
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-500">
                            Off
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <RowMenu job={job} onNavigate={(id) => navigate(`/jobs/${id}`, { state: { job } })} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white border-2 border-dashed border-neutral-200 rounded-2xl p-16 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Briefcase className="w-10 h-10 text-primary-600" />
          </div>
          <h3 className="text-xl font-bold text-neutral-900 mb-2">
            {searchQuery ? 'No jobs match your search' : 'No jobs yet'}
          </h3>
          <p className="text-neutral-500 mb-6 max-w-sm mx-auto text-sm">
            {searchQuery
              ? 'Try adjusting your search terms or clearing filters.'
              : 'Create your first job to start attracting top candidates with AI-powered matching.'}
          </p>
          {searchQuery ? (
            <button onClick={() => setSearchQuery('')} className="px-5 py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
              Clear Search
            </button>
          ) : (
            <button
              onClick={() => navigate('/jobs/create')}
              className="flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold text-sm transition-colors mx-auto shadow-lg shadow-primary-200"
            >
              <Plus className="w-5 h-5" />
              Create Your First Job
            </button>
          )}
        </div>
      )}
    </div>
  );
}
