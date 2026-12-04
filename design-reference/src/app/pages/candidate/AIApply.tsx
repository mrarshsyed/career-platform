import { useState } from 'react';
import {
  Zap,
  ChevronRight,
  CheckCircle2,
  Clock,
  SkipForward,
  Star,
  Plus,
  X,
  ExternalLink,
  Brain,
  TrendingUp,
} from 'lucide-react';

const activityLog = [
  {
    id: 1,
    type: 'applied',
    time: '2 hours ago',
    title: 'Staff Engineer at Linear',
    reason: 'Applied: 94% match, all requirements met, salary AED 42K aligned.',
    actionLabel: 'View Application',
  },
  {
    id: 2,
    type: 'recommended',
    time: '5 hours ago',
    title: 'Principal PM at Figma',
    reason: 'Recommend reviewing: 89% match. Requires your decision.',
    actionLabel: 'Review Now',
  },
  {
    id: 3,
    type: 'skipped',
    time: '8 hours ago',
    title: 'Data Analyst at Aramco',
    reason: 'Skipped: Salary AED 18K below your AED 30K minimum.',
    actionLabel: null,
  },
  {
    id: 4,
    type: 'skipped',
    time: 'Yesterday',
    title: 'Junior Developer at startup',
    reason: 'Skipped: Career level too junior for your experience.',
    actionLabel: null,
  },
  {
    id: 5,
    type: 'applied',
    time: 'Yesterday',
    title: 'Senior PM at Shopify',
    reason: 'Applied: 91% match, strong fintech overlap.',
    actionLabel: 'View Application',
  },
  {
    id: 6,
    type: 'skipped',
    time: '2 days ago',
    title: 'Product Manager at Corp',
    reason: 'Skipped: Mandatory PMP certification not in your profile.',
    actionLabel: null,
  },
];

const dotColor = {
  applied: 'bg-success-500',
  recommended: 'bg-primary-500',
  skipped: 'bg-neutral-300',
};

const dotLabel = {
  applied: 'Applied',
  recommended: 'Recommended',
  skipped: 'Skipped',
};

const dotTextColor = {
  applied: 'text-success-600',
  recommended: 'text-primary-600',
  skipped: 'text-neutral-400',
};

const pendingRecommendations = [
  {
    id: 1,
    title: 'Principal PM',
    company: 'Figma',
    match: 89,
    salary: 'AED 52K–65K / month',
    why: 'Strong career growth opportunity. 6/8 required skills match.',
  },
  {
    id: 2,
    title: 'Staff Engineer',
    company: 'Cloudflare',
    match: 85,
    salary: 'Remote',
    why: 'Excellent match for your cloud infrastructure aspirations.',
  },
];

export function CandidateAIApply() {
  const [isActive, setIsActive] = useState(true);
  const [growthMode, setGrowthMode] = useState(false);
  const [minMatch, setMinMatch] = useState('85');
  const [minReadiness, setMinReadiness] = useState('70');
  const [maxPerDay, setMaxPerDay] = useState(3);
  const [maxPerWeek, setMaxPerWeek] = useState(12);
  const [minSalary, setMinSalary] = useState(30000);

  const [titleTags, setTitleTags] = useState([
    'Senior Engineer',
    'Staff Engineer',
    'Principal Engineer',
    'Engineering Manager',
  ]);
  const [locationTags, setLocationTags] = useState(['Dubai', 'Remote', 'Abu Dhabi']);
  const [excludedCompanies, setExcludedCompanies] = useState([]);
  const [excludedIndustries, setExcludedIndustries] = useState([]);

  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newIndustry, setNewIndustry] = useState('');

  const [fullTime, setFullTime] = useState(true);
  const [contract, setContract] = useState(false);
  const [partTime, setPartTime] = useState(false);
  const [remote, setRemote] = useState(true);
  const [hybrid, setHybrid] = useState(true);
  const [onsite, setOnsite] = useState(false);

  const [dismissed, setDismissed] = useState([]);

  const pendingVisible = pendingRecommendations.filter((r) => !dismissed.includes(r.id));

  function addTag(list, setList, value, setValue) {
    const trimmed = value.trim();
    if (trimmed && !list.includes(trimmed)) {
      setList([...list, trimmed]);
    }
    setValue('');
  }

  function removeTag(list, setList, tag) {
    setList(list.filter((t) => t !== tag));
  }

  function handleTagKeyDown(e, list, setList, value, setValue) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(list, setList, value, setValue);
    }
  }

  function dismissRecommendation(id) {
    setDismissed([...dismissed, id]);
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* SECTION 1: STATUS HEADER CARD */}
      <div className="bg-gradient-to-r from-ai-600 to-primary-600 rounded-2xl p-6 text-white">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          {/* Left */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Zap className="w-6 h-6 text-white" />
              <span className="text-xl font-bold tracking-tight">AI Apply</span>
              <button
                onClick={() => setIsActive(!isActive)}
                className={`ml-2 px-4 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${
                  isActive
                    ? 'bg-success-500 border-success-400 text-white'
                    : 'bg-white/10 border-white/30 text-white/70'
                }`}
              >
                {isActive ? '● ACTIVE' : '○ PAUSED'}
              </button>
            </div>
            <p className="text-white/80 text-sm max-w-sm">
              Your AI Career Agent is actively monitoring and applying to matching opportunities
            </p>
          </div>

          {/* Right: 2x2 stat grid */}
          <div className="grid grid-cols-2 gap-3 min-w-[280px]">
            {[
              { label: 'Analyzed This Week', value: '47' },
              { label: 'Skipped by AI', value: '31', sub: 'Below your criteria' },
              { label: 'Recommended to You', value: '12' },
              { label: 'Automatically Applied', value: '4' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/10 rounded-xl p-3">
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-white/80 text-xs mt-0.5">{stat.label}</div>
                {stat.sub && <div className="text-white/50 text-xs mt-0.5">{stat.sub}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: AI ACTIVITY LOG */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-neutral-900">AI Activity Log</h2>
            <span className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 text-xs rounded-full font-medium">
              This Week
            </span>
          </div>
          <button className="text-primary-600 text-sm font-medium flex items-center gap-1 hover:text-primary-700 transition-colors">
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-0">
          {activityLog.map((item, index) => (
            <div key={item.id} className="flex gap-4 relative">
              {/* Timeline line */}
              {index < activityLog.length - 1 && (
                <div className="absolute left-[9px] top-5 bottom-0 w-px bg-neutral-100" />
              )}
              {/* Dot */}
              <div className="relative z-10 mt-1.5">
                <div className={`w-[18px] h-[18px] rounded-full ${dotColor[item.type]} flex-shrink-0`} />
              </div>
              {/* Content */}
              <div className="pb-5 flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-semibold uppercase tracking-wide ${dotTextColor[item.type]}`}>
                        {dotLabel[item.type]}
                      </span>
                      <span className="text-neutral-400 text-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.time}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-neutral-800 mt-0.5">{item.title}</div>
                    <div className="text-xs text-neutral-500 mt-0.5">{item.reason}</div>
                  </div>
                  {item.actionLabel && (
                    <button className="flex-shrink-0 text-xs text-primary-600 font-medium border border-primary-200 rounded-lg px-3 py-1.5 hover:bg-primary-50 transition-colors flex items-center gap-1">
                      {item.actionLabel} <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: AI APPLY PREFERENCES */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-neutral-900">AI Apply Preferences</h2>
          <p className="text-neutral-500 text-sm mt-0.5">These rules control when AI will automatically apply</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left column: Matching Criteria */}
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Matching Criteria</h3>

            {/* Minimum Match Score */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Minimum Match Score
              </label>
              <select
                value={minMatch}
                onChange={(e) => setMinMatch(e.target.value)}
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
              >
                {['70', '75', '80', '85', '90', '95'].map((v) => (
                  <option key={v} value={v}>{v}%</option>
                ))}
              </select>
            </div>

            {/* Minimum Opportunity Readiness */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Minimum Opportunity Readiness
              </label>
              <select
                value={minReadiness}
                onChange={(e) => setMinReadiness(e.target.value)}
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
              >
                {['60', '65', '70', '75', '80'].map((v) => (
                  <option key={v} value={v}>{v}%</option>
                ))}
              </select>
            </div>

            {/* Max per day */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Maximum Applications per Day
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxPerDay}
                onChange={(e) => setMaxPerDay(Number(e.target.value))}
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
              />
            </div>

            {/* Max per week */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Maximum Applications per Week
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={maxPerWeek}
                onChange={(e) => setMaxPerWeek(Number(e.target.value))}
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
              />
            </div>

            {/* Minimum Salary */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                Minimum Salary (AED / month)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-sm">AED</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={minSalary}
                  onChange={(e) => setMinSalary(Number(e.target.value))}
                  className="w-full border border-neutral-200 rounded-lg pl-12 pr-3 py-2 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
                />
              </div>
            </div>
          </div>

          {/* Right column: Filters */}
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">Filters</h3>

            {/* Preferred Job Titles */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Preferred Job Titles</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {titleTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs rounded-full font-medium"
                  >
                    {tag}
                    <button onClick={() => removeTag(titleTags, setTitleTags, tag)} className="text-primary-400 hover:text-primary-700">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, titleTags, setTitleTags, newTitle, setNewTitle)}
                  placeholder="Add title..."
                  className="flex-1 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-neutral-50"
                />
                <button
                  onClick={() => addTag(titleTags, setTitleTags, newTitle, setNewTitle)}
                  className="px-3 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>

            {/* Preferred Locations */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Preferred Locations</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {locationTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-ai-50 text-ai-700 text-xs rounded-full font-medium"
                  >
                    {tag}
                    <button onClick={() => removeTag(locationTags, setLocationTags, tag)} className="text-ai-400 hover:text-ai-700">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, locationTags, setLocationTags, newLocation, setNewLocation)}
                  placeholder="Add location..."
                  className="flex-1 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-neutral-50"
                />
                <button
                  onClick={() => addTag(locationTags, setLocationTags, newLocation, setNewLocation)}
                  className="px-3 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>

            {/* Employment Types */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Employment Types</label>
              <div className="space-y-1.5">
                {[
                  { label: 'Full-time', value: fullTime, set: setFullTime },
                  { label: 'Contract', value: contract, set: setContract },
                  { label: 'Part-time', value: partTime, set: setPartTime },
                ].map((opt) => (
                  <label key={opt.label} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={opt.value}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-neutral-700">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Workplace Type */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Workplace Type</label>
              <div className="space-y-1.5">
                {[
                  { label: 'Remote', value: remote, set: setRemote },
                  { label: 'Hybrid', value: hybrid, set: setHybrid },
                  { label: 'Onsite', value: onsite, set: setOnsite },
                ].map((opt) => (
                  <label key={opt.label} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={opt.value}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-neutral-700">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Excluded section */}
        <div className="mt-6 pt-6 border-t border-neutral-100">
          <h3 className="text-sm font-semibold text-error-600 uppercase tracking-wide mb-4">Excluded</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Excluded Companies */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Excluded Companies</label>
              <div className="flex flex-wrap gap-1.5 mb-2 min-h-[24px]">
                {excludedCompanies.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-error-50 text-error-700 text-xs rounded-full font-medium"
                  >
                    {tag}
                    <button onClick={() => removeTag(excludedCompanies, setExcludedCompanies, tag)} className="text-error-400 hover:text-error-700">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {excludedCompanies.length === 0 && (
                  <span className="text-xs text-neutral-400 italic">No companies excluded</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, excludedCompanies, setExcludedCompanies, newCompany, setNewCompany)}
                  placeholder="Add company..."
                  className="flex-1 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-error-500 bg-neutral-50"
                />
                <button
                  onClick={() => addTag(excludedCompanies, setExcludedCompanies, newCompany, setNewCompany)}
                  className="px-3 py-1.5 bg-error-500 text-white text-xs rounded-lg hover:bg-error-600 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>

            {/* Excluded Industries */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Excluded Industries</label>
              <div className="flex flex-wrap gap-1.5 mb-2 min-h-[24px]">
                {excludedIndustries.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-error-50 text-error-700 text-xs rounded-full font-medium"
                  >
                    {tag}
                    <button onClick={() => removeTag(excludedIndustries, setExcludedIndustries, tag)} className="text-error-400 hover:text-error-700">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {excludedIndustries.length === 0 && (
                  <span className="text-xs text-neutral-400 italic">No industries excluded</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newIndustry}
                  onChange={(e) => setNewIndustry(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, excludedIndustries, setExcludedIndustries, newIndustry, setNewIndustry)}
                  placeholder="Add industry..."
                  className="flex-1 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-error-500 bg-neutral-50"
                />
                <button
                  onClick={() => addTag(excludedIndustries, setExcludedIndustries, newIndustry, setNewIndustry)}
                  className="px-3 py-1.5 bg-error-500 text-white text-xs rounded-lg hover:bg-error-600 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Career Growth Mode */}
        <div className="mt-6">
          <div className="bg-ai-50 border border-ai-200 rounded-xl p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-ai-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4 text-ai-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-ai-800 uppercase tracking-wide flex items-center gap-2">
                    Career Growth Mode
                    {growthMode && (
                      <span className="px-2 py-0.5 bg-ai-200 text-ai-700 text-xs rounded-full font-medium normal-case tracking-normal">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ai-600 mt-0.5 max-w-sm">
                    Allow AI to consider carefully selected stretch opportunities that represent strong career progression
                  </p>
                </div>
              </div>
              {/* Toggle switch */}
              <button
                onClick={() => setGrowthMode(!growthMode)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-ai-500 focus:ring-offset-2 ${
                  growthMode ? 'bg-ai-500' : 'bg-neutral-200'
                }`}
                role="switch"
                aria-checked={growthMode}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition duration-200 ease-in-out ${
                    growthMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: PENDING RECOMMENDATIONS */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="flex items-center gap-3 mb-1">
          <h2 className="text-base font-semibold text-neutral-900">Waiting for Your Decision</h2>
          <span className="px-2.5 py-0.5 bg-warning-100 text-warning-600 text-xs rounded-full font-semibold">
            {pendingVisible.length}
          </span>
        </div>
        <p className="text-neutral-500 text-sm mb-5">
          AI recommends these but wants your approval before applying
        </p>

        {pendingVisible.length === 0 ? (
          <div className="text-center py-10 text-neutral-400 text-sm">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
            All recommendations reviewed
          </div>
        ) : (
          <div className="space-y-4">
            {pendingVisible.map((rec) => (
              <div
                key={rec.id}
                className="border border-neutral-200 rounded-xl p-5 hover:border-primary-200 hover:bg-primary-50/30 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-neutral-900">
                        {rec.title}
                      </h3>
                      <span className="text-neutral-400 text-sm">at</span>
                      <span className="text-sm font-semibold text-neutral-900">{rec.company}</span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-success-50 text-success-600 text-xs rounded-full font-semibold">
                        <Star className="w-3 h-3" />
                        {rec.match}% match
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-neutral-500 flex items-center gap-1">
                      <span className="font-medium text-neutral-700">{rec.salary}</span>
                    </div>
                    <div className="mt-2 flex items-start gap-1.5">
                      <Brain className="w-3.5 h-3.5 text-ai-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-neutral-600">{rec.why}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => dismissRecommendation(rec.id)}
                      className="px-3 py-1.5 border border-neutral-200 text-neutral-600 text-xs rounded-lg hover:bg-neutral-50 transition-colors font-medium"
                    >
                      Skip
                    </button>
                    <button className="px-4 py-1.5 bg-success-500 text-white text-xs rounded-lg hover:bg-success-600 transition-colors font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Apply Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
