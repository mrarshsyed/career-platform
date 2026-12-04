import { X, Building2, Users, Briefcase, TrendingUp, Sparkles, CreditCard, Palette, Settings, ExternalLink, Mail, Phone, Globe, Calendar, Activity } from 'lucide-react';
import { useState, useId } from 'react';
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface TenantDetailPanelProps {
  tenant: any;
  onClose: () => void;
}

export function TenantDetailPanel({ tenant, onClose }: TenantDetailPanelProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const gradientId = useId();

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'recruiters', label: 'Recruiters', icon: Users },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'ai-settings', label: 'AI Settings', icon: Sparkles }
  ];

  const usageData = [
    { month: 'Jan', requests: 4200, matches: 1800, hires: 45 },
    { month: 'Feb', requests: 5100, matches: 2200, hires: 52 },
    { month: 'Mar', requests: 6800, matches: 2900, hires: 68 },
    { month: 'Apr', requests: 7200, matches: 3100, hires: 71 },
    { month: 'May', requests: 8500, matches: 3600, hires: 89 }
  ];

  const revenueData = [
    { month: 'Jan', amount: 8400 },
    { month: 'Feb', amount: 8400 },
    { month: 'Mar', amount: 12600 },
    { month: 'Apr', amount: 12600 },
    { month: 'May', amount: 12600 }
  ];

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-end z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full md:w-[800px] h-full md:h-[90vh] md:rounded-l-2xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start gap-4">
              {tenant.logo ? (
                <img src={tenant.logo} alt={tenant.name} className="w-16 h-16 rounded-xl object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
                  <Building2 className="w-8 h-8 text-primary-600" />
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold text-neutral-900">{tenant.name}</h2>
                {tenant.domain && (
                  <div className="flex items-center gap-2 mt-1">
                    <Globe className="w-4 h-4 text-neutral-400" />
                    <p className="text-sm text-neutral-600">{tenant.domain}</p>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-medium">
                    {tenant.plan.charAt(0).toUpperCase() + tenant.plan.slice(1)} Plan
                  </span>
                  <span className="px-2 py-1 bg-success-100 text-success-700 rounded-full text-xs font-medium">
                    {tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-neutral-600" />
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <p className="text-xs text-neutral-500 mb-1">Recruiters</p>
              <p className="text-xl font-bold text-neutral-900">{tenant.recruiterCount}</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <p className="text-xs text-neutral-500 mb-1">Active Jobs</p>
              <p className="text-xl font-bold text-neutral-900">{tenant.jobsCount}</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <p className="text-xs text-neutral-500 mb-1">Candidates</p>
              <p className="text-xl font-bold text-neutral-900">{tenant.candidatesCount}</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <p className="text-xs text-neutral-500 mb-1">MRR</p>
              <p className="text-xl font-bold text-neutral-900">${(tenant.mrr / 1000).toFixed(1)}k</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-neutral-200 px-6">
          <div className="flex gap-6 overflow-x-auto">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 px-1 py-3 border-b-2 transition-colors whitespace-nowrap
                    ${activeTab === tab.id
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-neutral-600 hover:text-neutral-900'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Company Info */}
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Company Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 p-4 bg-neutral-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-neutral-400 mt-0.5" />
                    <div>
                      <p className="text-xs text-neutral-500">Joined Date</p>
                      <p className="text-sm font-medium text-neutral-900 mt-1">{tenant.joinedDate}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 bg-neutral-50 rounded-lg">
                    <Activity className="w-5 h-5 text-neutral-400 mt-0.5" />
                    <div>
                      <p className="text-xs text-neutral-500">Last Active</p>
                      <p className="text-sm font-medium text-neutral-900 mt-1">{tenant.lastActive}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Usage Trends */}
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">AI Usage & Performance</h3>
                <div className="bg-gradient-to-br from-ai-50 to-primary-50 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-ai-600" />
                      <span className="font-semibold text-neutral-900">Monthly AI Requests</span>
                    </div>
                    <span className="text-sm font-medium text-neutral-600">
                      {tenant.aiUsage.toLocaleString()} / {tenant.aiLimit.toLocaleString()}
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={usageData}>
                      <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-ai" />
                      <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} key="xaxis-ai" />
                      <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-ai" />
                      <Tooltip key="tooltip-ai" />
                      <Area type="monotone" dataKey="requests" stroke="#06b6d4" fillOpacity={1} fill={`url(#${gradientId})`} key="area-ai" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Hiring Metrics */}
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Hiring Performance</h3>
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={usageData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-hiring" />
                      <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} key="xaxis-hiring" />
                      <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-hiring" />
                      <Tooltip key="tooltip-hiring" />
                      <Bar dataKey="matches" fill="#4f46e5" radius={[4, 4, 0, 0]} key="bar-matches" />
                      <Bar dataKey="hires" fill="#10b981" radius={[4, 4, 0, 0]} key="bar-hires" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Recruiters Tab */}
          {activeTab === 'recruiters' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">Recruiter Team</h3>
                <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors">
                  Add Recruiter
                </button>
              </div>
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-neutral-900">Recruiter {i}</p>
                      <p className="text-sm text-neutral-500">recruiter{i}@{tenant.domain}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-neutral-900">{12 + i * 3} Active Jobs</p>
                      <p className="text-xs text-neutral-500">{45 + i * 8} Candidates</p>
                    </div>
                    <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                      <ExternalLink className="w-4 h-4 text-neutral-600" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Jobs Tab */}
          {activeTab === 'jobs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">Active Job Postings</h3>
                <span className="text-sm text-neutral-600">{tenant.jobsCount} total jobs</span>
              </div>
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="p-4 bg-white border border-neutral-200 rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-neutral-900">Senior Software Engineer {i}</h4>
                      <p className="text-sm text-neutral-600 mt-1">Engineering · Full-time · Remote</p>
                    </div>
                    <span className="px-2 py-1 bg-success-100 text-success-700 rounded-full text-xs font-medium">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-neutral-600">
                    <span>{18 + i * 5} Applicants</span>
                    <span>{3 + i} Interviews</span>
                    <span>Posted {i + 2} days ago</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Billing Tab */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Current Subscription</h3>
                <div className="bg-gradient-to-br from-primary-50 to-secondary-50 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-neutral-600">Current Plan</p>
                      <p className="text-2xl font-bold text-neutral-900 mt-1">
                        {tenant.plan.charAt(0).toUpperCase() + tenant.plan.slice(1)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-neutral-600">Monthly Revenue</p>
                      <p className="text-2xl font-bold text-neutral-900 mt-1">${(tenant.mrr / 1000).toFixed(1)}k</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-6">
                    <div className="bg-white/50 rounded-lg p-3">
                      <p className="text-xs text-neutral-600">Recruiter Seats</p>
                      <p className="text-lg font-semibold text-neutral-900 mt-1">{tenant.recruiterCount} / 10</p>
                    </div>
                    <div className="bg-white/50 rounded-lg p-3">
                      <p className="text-xs text-neutral-600">AI Requests</p>
                      <p className="text-lg font-semibold text-neutral-900 mt-1">{tenant.aiUsage.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Revenue History</h3>
                <div className="bg-white border border-neutral-200 rounded-xl p-6">
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-revenue" />
                      <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} key="xaxis-revenue" />
                      <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-revenue" />
                      <Tooltip key="tooltip-revenue" />
                      <Line type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={2} key="line-revenue" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Branding Tab */}
          {activeTab === 'branding' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Brand Assets</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-6 bg-neutral-50 border-2 border-dashed border-neutral-300 rounded-xl text-center">
                    <Palette className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-neutral-900">Company Logo</p>
                    <p className="text-xs text-neutral-500 mt-1">Upload logo</p>
                  </div>
                  <div className="p-6 bg-neutral-50 border-2 border-dashed border-neutral-300 rounded-xl text-center">
                    <Palette className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-neutral-900">Brand Colors</p>
                    <p className="text-xs text-neutral-500 mt-1">Configure palette</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Custom Domain</h3>
                <div className="p-4 bg-white border border-neutral-200 rounded-lg">
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Career Page Domain
                  </label>
                  <input
                    type="text"
                    placeholder="careers.acme.com"
                    className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* AI Settings Tab */}
          {activeTab === 'ai-settings' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">AI Configuration</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-white border border-neutral-200 rounded-lg">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="font-medium text-neutral-900">AI-Powered Matching</p>
                        <p className="text-sm text-neutral-600 mt-1">Automatically match candidates to jobs</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                    </label>
                  </div>
                  <div className="p-4 bg-white border border-neutral-200 rounded-lg">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="font-medium text-neutral-900">Smart Recommendations</p>
                        <p className="text-sm text-neutral-600 mt-1">AI-driven candidate suggestions</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                    </label>
                  </div>
                  <div className="p-4 bg-white border border-neutral-200 rounded-lg">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="font-medium text-neutral-900">Resume Parsing</p>
                        <p className="text-sm text-neutral-600 mt-1">Extract structured data from resumes</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Usage Limits</h3>
                <div className="p-4 bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-medium text-neutral-900">Monthly AI Request Limit</p>
                    <p className="text-lg font-bold text-neutral-900">{tenant.aiLimit.toLocaleString()}</p>
                  </div>
                  <div className="w-full h-3 bg-white rounded-full overflow-hidden">
                    <div
                      className="h-full bg-ai-500"
                      style={{ width: `${(tenant.aiUsage / tenant.aiLimit) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-neutral-600 mt-2">
                    {tenant.aiUsage.toLocaleString()} requests used this month
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
