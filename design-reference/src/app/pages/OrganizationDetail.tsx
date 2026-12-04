import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import {
  ArrowLeft, Building2, Globe, Calendar, Activity, Users, Briefcase,
  TrendingUp, Sparkles, CreditCard, Palette, Settings, ExternalLink,
  Edit2, Ban, Download, CheckCircle, Zap, Target, Award, Mail,
  MapPin, Shield, Clock, DollarSign, AlertTriangle, Plus, MoreHorizontal,
  ChevronRight, UserCheck, FileText, Star, ArrowUpRight, RefreshCw
} from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { allTenants } from '../data/tenants';

const planColors: Record<string, string> = {
  starter: 'bg-neutral-100 text-neutral-700',
  professional: 'bg-primary-100 text-primary-700',
  enterprise: 'bg-secondary-100 text-secondary-700',
  trial: 'bg-warning-100 text-warning-700'
};

const statusConfig: Record<string, { bg: string; dot: string; label: string }> = {
  active: { bg: 'bg-success-100 text-success-700', dot: 'bg-success-500', label: 'Active' },
  trial: { bg: 'bg-warning-100 text-warning-700', dot: 'bg-warning-500', label: 'Trial' },
  suspended: { bg: 'bg-error-100 text-error-700', dot: 'bg-error-500', label: 'Suspended' },
  inactive: { bg: 'bg-neutral-100 text-neutral-700', dot: 'bg-neutral-400', label: 'Inactive' }
};

const usageData = [
  { month: 'Jan', requests: 4200, matches: 1840, hires: 45 },
  { month: 'Feb', requests: 5100, matches: 2210, hires: 52 },
  { month: 'Mar', requests: 6800, matches: 2930, hires: 68 },
  { month: 'Apr', requests: 7200, matches: 3140, hires: 71 },
  { month: 'May', requests: 8500, matches: 3620, hires: 89 },
  { month: 'Jun', requests: 8542, matches: 3780, hires: 94 }
];

const revenueData = [
  { month: 'Jan', mrr: 8400, arr: 100800 },
  { month: 'Feb', mrr: 8400, arr: 100800 },
  { month: 'Mar', mrr: 12600, arr: 151200 },
  { month: 'Apr', mrr: 12600, arr: 151200 },
  { month: 'May', mrr: 12600, arr: 151200 },
  { month: 'Jun', mrr: 12600, arr: 151200 }
];

const mockRecruiters = [
  { id: 1, name: 'Sarah Chen', email: 'sarah.chen', role: 'Senior Recruiter', activeJobs: 18, pipeline: 124, hires: 12, lastActive: '2 min ago', status: 'active' },
  { id: 2, name: 'Marcus Williams', email: 'marcus.w', role: 'Technical Recruiter', activeJobs: 14, pipeline: 98, hires: 9, lastActive: '1 hr ago', status: 'active' },
  { id: 3, name: 'Priya Patel', email: 'priya.p', role: 'Lead Recruiter', activeJobs: 22, pipeline: 156, hires: 18, lastActive: '30 min ago', status: 'active' },
  { id: 4, name: 'Jordan Lee', email: 'jordan.l', role: 'Recruiter', activeJobs: 11, pipeline: 72, hires: 6, lastActive: '3 hr ago', status: 'active' },
  { id: 5, name: 'Alex Rivera', email: 'alex.r', role: 'Sourcing Specialist', activeJobs: 8, pipeline: 54, hires: 4, lastActive: 'Yesterday', status: 'inactive' }
];

const mockJobs = [
  { id: 1, title: 'Senior Software Engineer', dept: 'Engineering', type: 'Full-time', location: 'Remote', applicants: 48, interviews: 6, offers: 1, posted: '3 days ago', status: 'active', aiScore: 92 },
  { id: 2, title: 'Product Manager', dept: 'Product', type: 'Full-time', location: 'San Francisco', applicants: 67, interviews: 9, offers: 2, posted: '5 days ago', status: 'active', aiScore: 88 },
  { id: 3, title: 'UX Designer', dept: 'Design', type: 'Full-time', location: 'New York', applicants: 34, interviews: 4, offers: 0, posted: '1 week ago', status: 'active', aiScore: 76 },
  { id: 4, title: 'Data Scientist', dept: 'Analytics', type: 'Full-time', location: 'Remote', applicants: 29, interviews: 3, offers: 1, posted: '2 weeks ago', status: 'active', aiScore: 95 },
  { id: 5, title: 'DevOps Engineer', dept: 'Infrastructure', type: 'Contract', location: 'Remote', applicants: 15, interviews: 2, offers: 0, posted: '3 weeks ago', status: 'paused', aiScore: 81 }
];

const mockActivity = [
  { id: 1, type: 'hire', text: 'Offer accepted — Senior Engineer role filled', time: '2 hours ago', icon: CheckCircle, color: 'text-success-600 bg-success-50' },
  { id: 2, type: 'ai', text: 'AI matched 12 candidates to Product Manager role', time: '4 hours ago', icon: Sparkles, color: 'text-ai-600 bg-ai-50' },
  { id: 3, type: 'job', text: 'New job posted: Data Scientist (Remote)', time: 'Yesterday', icon: Briefcase, color: 'text-primary-600 bg-primary-50' },
  { id: 4, type: 'user', text: 'New recruiter Sarah Chen added to team', time: '2 days ago', icon: UserCheck, color: 'text-secondary-600 bg-secondary-50' },
  { id: 5, type: 'alert', text: 'AI usage at 85% of monthly limit', time: '3 days ago', icon: AlertTriangle, color: 'text-warning-600 bg-warning-50' }
];

const billingHistory = [
  { date: 'Jun 1, 2026', description: 'Enterprise Plan — Monthly', amount: '$12,600', status: 'paid' },
  { date: 'May 1, 2026', description: 'Enterprise Plan — Monthly', amount: '$12,600', status: 'paid' },
  { date: 'Apr 1, 2026', description: 'Enterprise Plan — Monthly', amount: '$12,600', status: 'paid' },
  { date: 'Mar 1, 2026', description: 'Plan Upgrade: Pro → Enterprise', amount: '$12,600', status: 'paid' },
  { date: 'Feb 1, 2026', description: 'Professional Plan — Monthly', amount: '$5,400', status: 'paid' }
];

const tabs = [
  { id: 'overview', label: 'Overview', icon: Building2 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'ai-config', label: 'AI Config', icon: Sparkles }
];

export function OrganizationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const [aiFeatures, setAiFeatures] = useState({
    matching: true,
    recommendations: true,
    resumeParsing: true,
    interviewScheduling: false,
    salaryBenchmark: true,
    biasDetection: false
  });

  const tenant = (location.state as any)?.tenant ?? allTenants.find(t => t.id === id);

  if (!tenant) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-neutral-400" />
          </div>
          <h3 className="text-lg font-semibold text-neutral-900 mb-2">Organization not found</h3>
          <p className="text-neutral-500 mb-6">The organization you are looking for does not exist.</p>
          <button
            onClick={() => navigate('/organizations')}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors"
          >
            Back to Organizations
          </button>
        </div>
      </div>
    );
  }

  const aiUsagePercent = Math.round((tenant.aiUsage / tenant.aiLimit) * 100);
  const status = statusConfig[tenant.status] ?? statusConfig.inactive;
  const aiHealthScore = aiUsagePercent > 90 ? 'critical' : aiUsagePercent > 70 ? 'good' : 'excellent';
  const healthColor = aiHealthScore === 'critical' ? 'text-error-600' : aiHealthScore === 'good' ? 'text-warning-600' : 'text-success-600';
  const healthBg = aiHealthScore === 'critical' ? 'from-error-50 to-error-100' : aiHealthScore === 'good' ? 'from-warning-50 to-warning-100' : 'from-success-50 to-success-100';

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8 font-[Inter,sans-serif]">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <button
          onClick={() => navigate('/organizations')}
          className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Organizations
        </button>
        <ChevronRight className="w-4 h-4 text-neutral-300" />
        <span className="font-medium text-neutral-900">{tenant.name}</span>
      </div>

      {/* Hero Header */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden mb-6 shadow-sm">
        {/* Top gradient band */}
        <div className="h-2 bg-gradient-to-r from-primary-500 via-secondary-500 to-ai-500" />

        <div className="p-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            {/* Identity */}
            <div className="flex items-start gap-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center flex-shrink-0 shadow-sm border border-primary-100">
                <Building2 className="w-10 h-10 text-primary-600" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl font-bold text-neutral-900">{tenant.name}</h1>
                  <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${status.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>
                {tenant.domain && (
                  <div className="flex items-center gap-2 text-neutral-500 text-sm mb-3">
                    <Globe className="w-4 h-4" />
                    <span>{tenant.domain}</span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </div>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${planColors[tenant.plan]}`}>
                    {tenant.plan.charAt(0).toUpperCase() + tenant.plan.slice(1)} Plan
                  </span>
                  <span className="text-neutral-300 text-xs">•</span>
                  <span className="text-xs text-neutral-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Joined {tenant.joinedDate}
                  </span>
                  <span className="text-neutral-300 text-xs">•</span>
                  <span className="text-xs text-neutral-500 flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    Active {tenant.lastActive}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <Download className="w-4 h-4" />
                Export
              </button>
              <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <Settings className="w-4 h-4" />
                Settings
              </button>
              {tenant.status !== 'suspended' ? (
                <button className="flex items-center gap-2 px-3.5 py-2 bg-error-50 hover:bg-error-100 border border-error-200 text-error-700 rounded-lg font-medium text-sm transition-colors">
                  <Ban className="w-4 h-4" />
                  Suspend
                </button>
              ) : (
                <button className="flex items-center gap-2 px-3.5 py-2 bg-success-50 hover:bg-success-100 border border-success-200 text-success-700 rounded-lg font-medium text-sm transition-colors">
                  <CheckCircle className="w-4 h-4" />
                  Reactivate
                </button>
              )}
              <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors shadow-sm">
                <Edit2 className="w-4 h-4" />
                Edit Organization
              </button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-8 pt-6 border-t border-neutral-100">
            {[
              { label: 'Recruiters', value: tenant.recruiterCount.toString(), icon: Users, color: 'text-primary-600', bg: 'bg-primary-50' },
              { label: 'Active Jobs', value: tenant.jobsCount.toString(), icon: Briefcase, color: 'text-secondary-600', bg: 'bg-secondary-50' },
              { label: 'Candidates', value: tenant.candidatesCount.toLocaleString(), icon: Target, color: 'text-ai-600', bg: 'bg-ai-50' },
              { label: 'Monthly Revenue', value: `$${(tenant.mrr / 1000).toFixed(1)}k`, icon: DollarSign, color: 'text-success-600', bg: 'bg-success-50' },
              { label: 'AI Usage', value: `${aiUsagePercent}%`, icon: Sparkles, color: aiUsagePercent > 90 ? 'text-error-600' : 'text-warning-600', bg: aiUsagePercent > 90 ? 'bg-error-50' : 'bg-warning-50' },
              { label: 'Match Rate', value: '87%', icon: Award, color: 'text-secondary-600', bg: 'bg-secondary-50' }
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50">
                  <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500 leading-none mb-1">{stat.label}</p>
                    <p className="text-lg font-bold text-neutral-900 leading-none">{stat.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-white border border-neutral-200 rounded-xl p-1 mb-6 overflow-x-auto shadow-sm">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Overview Tab ── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="xl:col-span-2 space-y-6">

            {/* KPI Row */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Avg. Time to Hire', value: '18 days', change: '-3 days', positive: true, icon: Clock },
                { label: 'Offer Accept Rate', value: '76%', change: '+8%', positive: true, icon: UserCheck },
                { label: 'Cost per Hire', value: '$4,200', change: '-$340', positive: true, icon: DollarSign }
              ].map((kpi, i) => {
                const Icon = kpi.icon;
                return (
                  <div key={i} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-neutral-500">{kpi.label}</p>
                      <Icon className="w-4 h-4 text-neutral-400" />
                    </div>
                    <p className="text-2xl font-bold text-neutral-900 mb-1">{kpi.value}</p>
                    <span className={`text-xs font-medium ${kpi.positive ? 'text-success-600' : 'text-error-600'}`}>
                      {kpi.change} vs last month
                    </span>
                  </div>
                );
              })}
            </div>

            {/* AI Usage Chart */}
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-base font-semibold text-neutral-900">AI Activity Trends</h3>
                  <p className="text-sm text-neutral-500 mt-0.5">Requests, matches & hires over 6 months</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-neutral-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-ai-500 inline-block" />Requests</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary-500 inline-block" />Matches</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={usageData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f0ef" vertical={false} />
                  <XAxis dataKey="month" stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: '8px', fontSize: '12px' }}
                    cursor={{ stroke: '#e7e5e4' }}
                  />
                  <Line type="monotone" dataKey="requests" stroke="#06b6d4" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="matches" stroke="#6366f1" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Hiring Performance */}
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-base font-semibold text-neutral-900">Hiring Funnel Performance</h3>
                  <p className="text-sm text-neutral-500 mt-0.5">Matches vs successful hires per month</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-neutral-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-primary-500 inline-block" />Matches</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-success-500 inline-block" />Hires</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={usageData} barGap={4} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f0ef" vertical={false} />
                  <XAxis dataKey="month" stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar dataKey="matches" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hires" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">

            {/* Health Score */}
            <div className={`bg-gradient-to-br ${healthBg} border rounded-xl p-5`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-neutral-900">Platform Health</h3>
                <Shield className={`w-5 h-5 ${healthColor}`} />
              </div>
              <div className="flex items-end gap-2 mb-3">
                <span className={`text-4xl font-bold ${healthColor}`}>
                  {aiHealthScore === 'excellent' ? '98' : aiHealthScore === 'good' ? '82' : '61'}
                </span>
                <span className="text-sm text-neutral-500 mb-1">/ 100</span>
              </div>
              <p className={`text-xs font-medium capitalize ${healthColor} mb-4`}>{aiHealthScore} health</p>
              <div className="space-y-2.5">
                {[
                  { label: 'Uptime', value: '99.98%', ok: true },
                  { label: 'API Response', value: '124ms', ok: true },
                  { label: 'AI Quota', value: `${aiUsagePercent}%`, ok: aiUsagePercent < 90 }
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-neutral-600">{item.label}</span>
                    <span className={`font-semibold flex items-center gap-1 ${item.ok ? 'text-success-700' : 'text-error-700'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${item.ok ? 'bg-success-500' : 'bg-error-500'}`} />
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Organization Details */}
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Organization Details</h3>
              <div className="space-y-3">
                {[
                  { icon: Globe, label: 'Website', value: tenant.domain ?? '—' },
                  { icon: Mail, label: 'Admin Email', value: `admin@${tenant.domain ?? 'company.com'}` },
                  { icon: MapPin, label: 'Industry', value: 'Technology' },
                  { icon: Users, label: 'Company Size', value: '500–2,000 employees' },
                  { icon: Calendar, label: 'Member Since', value: tenant.joinedDate },
                  { icon: RefreshCw, label: 'Billing Cycle', value: 'Monthly' }
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} className="flex items-start gap-3">
                      <Icon className="w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-neutral-400">{item.label}</p>
                        <p className="text-sm font-medium text-neutral-900">{item.value}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Usage Ring */}
            <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-ai-600" />
                  <h3 className="text-sm font-semibold text-neutral-900">AI Quota</h3>
                </div>
                <span className="text-xs font-semibold text-ai-700">{aiUsagePercent}% used</span>
              </div>
              <div className="w-full h-2.5 bg-white rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full transition-all ${
                    aiUsagePercent > 90 ? 'bg-error-500' : aiUsagePercent > 70 ? 'bg-warning-500' : 'bg-ai-500'
                  }`}
                  style={{ width: `${aiUsagePercent}%` }}
                />
              </div>
              <p className="text-xs text-neutral-500">
                {tenant.aiUsage.toLocaleString()} of {tenant.aiLimit.toLocaleString()} requests used
              </p>
              <p className="text-xs text-neutral-400 mt-1">Resets in 14 days</p>
            </div>

            {/* Recent Activity */}
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-neutral-900">Recent Activity</h3>
                <button className="text-xs text-primary-600 hover:text-primary-700 font-medium">View all</button>
              </div>
              <div className="space-y-3">
                {mockActivity.map(item => {
                  const Icon = item.icon;
                  return (
                    <div key={item.id} className="flex items-start gap-3">
                      <div className={`w-7 h-7 rounded-lg ${item.color} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="text-xs text-neutral-700 leading-relaxed">{item.text}</p>
                        <p className="text-xs text-neutral-400 mt-0.5">{item.time}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Team Tab ── */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-neutral-900">Recruiter Team</h2>
              <p className="text-sm text-neutral-500 mt-0.5">{tenant.recruiterCount} recruiters across all roles</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
              <Plus className="w-4 h-4" />
              Add Recruiter
            </button>
          </div>

          {/* Team Stats */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Total Recruiters', value: tenant.recruiterCount, icon: Users, color: 'bg-primary-50 text-primary-600' },
              { label: 'Active This Week', value: Math.floor(tenant.recruiterCount * 0.8), icon: Activity, color: 'bg-success-50 text-success-600' },
              { label: 'Avg. Pipeline', value: '95', icon: Target, color: 'bg-secondary-50 text-secondary-600' },
              { label: 'Total Hires (QTD)', value: '49', icon: Award, color: 'bg-ai-50 text-ai-600' }
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
                  <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-bold text-neutral-900">{stat.value}</p>
                  <p className="text-sm text-neutral-500 mt-0.5">{stat.label}</p>
                </div>
              );
            })}
          </div>

          {/* Recruiter Table */}
          <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50">
              <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                <div className="col-span-4">Recruiter</div>
                <div className="col-span-2 text-center">Active Jobs</div>
                <div className="col-span-2 text-center">Pipeline</div>
                <div className="col-span-1 text-center">Hires</div>
                <div className="col-span-2 text-right">Last Active</div>
                <div className="col-span-1 text-right">Status</div>
              </div>
            </div>
            <div className="divide-y divide-neutral-100">
              {mockRecruiters.map(recruiter => (
                <div key={recruiter.id} className="px-6 py-4 hover:bg-neutral-50 transition-colors">
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-primary-700">{recruiter.name.split(' ').map(n => n[0]).join('')}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">{recruiter.name}</p>
                        <p className="text-xs text-neutral-500">{recruiter.email}@{tenant.domain}</p>
                      </div>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className="text-sm font-semibold text-neutral-900">{recruiter.activeJobs}</span>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className="text-sm font-semibold text-neutral-900">{recruiter.pipeline}</span>
                    </div>
                    <div className="col-span-1 text-center">
                      <span className="text-sm font-semibold text-success-700">{recruiter.hires}</span>
                    </div>
                    <div className="col-span-2 text-right">
                      <span className="text-xs text-neutral-500">{recruiter.lastActive}</span>
                    </div>
                    <div className="col-span-1 text-right">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        recruiter.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        {recruiter.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Jobs Tab ── */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-neutral-900">Job Postings</h2>
              <p className="text-sm text-neutral-500 mt-0.5">{tenant.jobsCount} total positions</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
              <Plus className="w-4 h-4" />
              Post New Job
            </button>
          </div>

          {/* Jobs Stats */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Active Positions', value: tenant.jobsCount - 2, color: 'bg-success-50 text-success-600', icon: Briefcase },
              { label: 'Paused', value: 2, color: 'bg-warning-50 text-warning-600', icon: Clock },
              { label: 'Total Applicants', value: '193', color: 'bg-primary-50 text-primary-600', icon: Users },
              { label: 'Avg. AI Match Score', value: '87%', color: 'bg-ai-50 text-ai-600', icon: Sparkles }
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
                  <div className={`w-9 h-9 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-bold text-neutral-900">{stat.value}</p>
                  <p className="text-sm text-neutral-500 mt-0.5">{stat.label}</p>
                </div>
              );
            })}
          </div>

          {/* Jobs List */}
          <div className="space-y-3">
            {mockJobs.map(job => (
              <div key={job.id} className="bg-white border border-neutral-200 rounded-xl p-5 hover:shadow-md transition-all shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-neutral-900">{job.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        job.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-warning-100 text-warning-700'
                      }`}>
                        {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-neutral-500">
                      <span>{job.dept}</span>
                      <span>•</span>
                      <span>{job.type}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {job.location}
                      </span>
                      <span>•</span>
                      <span>Posted {job.posted}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-ai-50 border border-ai-100 rounded-lg">
                      <Sparkles className="w-3.5 h-3.5 text-ai-600" />
                      <span className="text-xs font-semibold text-ai-700">{job.aiScore}% AI Score</span>
                    </div>
                    <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                      <ExternalLink className="w-4 h-4 text-neutral-500" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-6 mt-4 pt-4 border-t border-neutral-100">
                  {[
                    { label: 'Applicants', value: job.applicants },
                    { label: 'Interviews', value: job.interviews },
                    { label: 'Offers', value: job.offers }
                  ].map((stat, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xl font-bold text-neutral-900">{stat.value}</span>
                      <span className="text-sm text-neutral-500">{stat.label}</span>
                    </div>
                  ))}
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs text-neutral-400 mb-1">
                      <span>Funnel progress</span>
                      <span>{Math.round((job.interviews / job.applicants) * 100)}% interview rate</span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${Math.round((job.interviews / job.applicants) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Billing Tab ── */}
      {activeTab === 'billing' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            {/* Current Plan */}
            <div className="bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-primary-200 text-sm font-medium mb-1">Current Plan</p>
                  <h2 className="text-3xl font-bold">
                    {tenant.plan.charAt(0).toUpperCase() + tenant.plan.slice(1)}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-primary-200 text-sm font-medium mb-1">Monthly Revenue</p>
                  <p className="text-3xl font-bold">${(tenant.mrr / 1000).toFixed(1)}k</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Recruiter Seats', value: `${tenant.recruiterCount} / 50` },
                  { label: 'AI Requests', value: `${tenant.aiUsage.toLocaleString()} / mo` },
                  { label: 'Next Renewal', value: 'Sep 1, 2026' }
                ].map((item, i) => (
                  <div key={i} className="bg-white/10 rounded-xl p-3">
                    <p className="text-primary-200 text-xs mb-1">{item.label}</p>
                    <p className="font-semibold text-white text-sm">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 mt-6 pt-4 border-t border-white/20">
                <button className="px-4 py-2 bg-white text-primary-700 hover:bg-primary-50 rounded-lg font-medium text-sm transition-colors">
                  Upgrade Plan
                </button>
                <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium text-sm transition-colors">
                  Manage Subscription
                </button>
              </div>
            </div>

            {/* Revenue Chart */}
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-base font-semibold text-neutral-900">Revenue History</h3>
                  <p className="text-sm text-neutral-500 mt-0.5">Monthly recurring revenue over 6 months</p>
                </div>
                <div className="flex items-center gap-1.5 text-success-600 text-sm font-medium">
                  <ArrowUpRight className="w-4 h-4" />
                  +50% growth
                </div>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={revenueData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f0ef" vertical={false} />
                  <XAxis dataKey="month" stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(v: number) => [`$${v.toLocaleString()}`, 'MRR']}
                  />
                  <Line type="monotone" dataKey="mrr" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Payment History */}
            <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-100">
                <h3 className="text-base font-semibold text-neutral-900">Payment History</h3>
              </div>
              <div className="px-6 py-3 bg-neutral-50 border-b border-neutral-100">
                <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  <div className="col-span-3">Date</div>
                  <div className="col-span-6">Description</div>
                  <div className="col-span-2 text-right">Amount</div>
                  <div className="col-span-1 text-right">Status</div>
                </div>
              </div>
              <div className="divide-y divide-neutral-100">
                {billingHistory.map((item, i) => (
                  <div key={i} className="px-6 py-4 hover:bg-neutral-50 transition-colors">
                    <div className="grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-3 text-sm text-neutral-500">{item.date}</div>
                      <div className="col-span-6 text-sm text-neutral-900">{item.description}</div>
                      <div className="col-span-2 text-right text-sm font-semibold text-neutral-900">{item.amount}</div>
                      <div className="col-span-1 text-right">
                        <span className="inline-flex px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-medium">Paid</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Billing Sidebar */}
          <div className="space-y-5">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Plan Includes</h3>
              <div className="space-y-2.5">
                {[
                  'Up to 50 recruiter seats',
                  'Unlimited job postings',
                  `${tenant.aiLimit.toLocaleString()} AI requests/month`,
                  'Advanced analytics dashboard',
                  'Custom branding & white-label',
                  'SSO & SAML integration',
                  'Priority support (24/7)',
                  'Dedicated customer success manager'
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-neutral-700">
                    <CheckCircle className="w-4 h-4 text-success-500 flex-shrink-0" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Billing Contact</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <span className="text-xs font-semibold text-primary-700">AC</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">Account Admin</p>
                    <p className="text-xs text-neutral-500">admin@{tenant.domain}</p>
                  </div>
                </div>
                <button className="w-full mt-2 px-3 py-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
                  <Edit2 className="w-3.5 h-3.5" />
                  Update Billing Contact
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Branding Tab ── */}
      {activeTab === 'branding' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Logo */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-1">Company Logo</h3>
            <p className="text-sm text-neutral-500 mb-5">Appears on career pages and candidate emails</p>
            <div className="border-2 border-dashed border-neutral-300 rounded-xl p-10 text-center hover:border-primary-400 transition-colors cursor-pointer group">
              <div className="w-16 h-16 bg-neutral-100 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:bg-primary-50 transition-colors">
                <Palette className="w-8 h-8 text-neutral-400 group-hover:text-primary-500 transition-colors" />
              </div>
              <p className="text-sm font-medium text-neutral-700 mb-1">Drop your logo here</p>
              <p className="text-xs text-neutral-400">PNG, SVG, WebP — max 2MB, 512×512px min</p>
              <button className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors">
                Upload Logo
              </button>
            </div>
          </div>

          {/* Brand Colors */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-1">Brand Colors</h3>
            <p className="text-sm text-neutral-500 mb-5">Customize the look of your career portal</p>
            <div className="space-y-4">
              {[
                { label: 'Primary Color', value: '#6366f1', desc: 'Buttons, links, accents' },
                { label: 'Accent Color', value: '#a855f7', desc: 'Highlights, badges' },
                { label: 'Background', value: '#ffffff', desc: 'Page background' }
              ].map((color, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg border border-neutral-200 shadow-sm" style={{ background: color.value }} />
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{color.label}</p>
                      <p className="text-xs text-neutral-400">{color.desc}</p>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-neutral-500">{color.value}</span>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg font-medium text-sm transition-colors">
              Open Color Editor
            </button>
          </div>

          {/* Custom Domain */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-1">Custom Career Domain</h3>
            <p className="text-sm text-neutral-500 mb-5">Host your career page on your own domain</p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">Career Page URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    defaultValue={`careers.${tenant.domain}`}
                    className="flex-1 px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                  <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors whitespace-nowrap">
                    Verify Domain
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-success-50 border border-success-200 rounded-lg">
                <CheckCircle className="w-4 h-4 text-success-600 flex-shrink-0" />
                <p className="text-xs text-success-700 font-medium">Domain verified and active</p>
              </div>
            </div>
          </div>

          {/* Email Template */}
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-1">Email Templates</h3>
            <p className="text-sm text-neutral-500 mb-5">Customize candidate-facing communications</p>
            <div className="space-y-2">
              {[
                { name: 'Application Received', status: 'Customized' },
                { name: 'Interview Invitation', status: 'Default' },
                { name: 'Offer Letter', status: 'Customized' },
                { name: 'Rejection Notice', status: 'Default' }
              ].map((tmpl, i) => (
                <div key={i} className="flex items-center justify-between p-3 hover:bg-neutral-50 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-neutral-400" />
                    <span className="text-sm text-neutral-900">{tmpl.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium ${tmpl.status === 'Customized' ? 'text-primary-600' : 'text-neutral-400'}`}>
                      {tmpl.status}
                    </span>
                    <button className="text-xs text-primary-600 hover:text-primary-700 font-medium">Edit</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── AI Config Tab ── */}
      {activeTab === 'ai-config' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            {/* Usage Quota */}
            <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-100 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-ai-600" />
                <h3 className="text-base font-semibold text-neutral-900">AI Request Quota</h3>
              </div>
              <div className="flex items-end justify-between mb-3">
                <div>
                  <p className="text-4xl font-bold text-neutral-900">{tenant.aiUsage.toLocaleString()}</p>
                  <p className="text-sm text-neutral-500 mt-1">of {tenant.aiLimit.toLocaleString()} monthly requests used</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-neutral-900">{aiUsagePercent}%</p>
                  <p className="text-sm text-neutral-500 mt-1">consumed</p>
                </div>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden shadow-inner mb-2">
                <div
                  className={`h-full rounded-full transition-all ${
                    aiUsagePercent > 90 ? 'bg-error-500' : aiUsagePercent > 70 ? 'bg-warning-500' : 'bg-ai-500'
                  }`}
                  style={{ width: `${aiUsagePercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-neutral-500 mt-1">
                <span>Resets in 14 days</span>
                <span>{(tenant.aiLimit - tenant.aiUsage).toLocaleString()} requests remaining</span>
              </div>
              <div className="flex gap-3 mt-4">
                <button className="px-4 py-2 bg-ai-600 hover:bg-ai-700 text-white rounded-lg font-medium text-sm transition-colors">
                  Increase Quota
                </button>
                <button className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                  Set Alert Threshold
                </button>
              </div>
            </div>

            {/* Feature Toggles */}
            <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-100">
                <h3 className="text-base font-semibold text-neutral-900">AI Features</h3>
                <p className="text-sm text-neutral-500 mt-0.5">Enable or disable AI capabilities for this organization</p>
              </div>
              <div className="divide-y divide-neutral-100">
                {[
                  { key: 'matching' as const, label: 'AI-Powered Matching', desc: 'Automatically match candidates to open roles using ML scoring', icon: Target, badge: null },
                  { key: 'recommendations' as const, label: 'Smart Recommendations', desc: 'Surface top candidates proactively before recruiters search', icon: Star, badge: 'Popular' },
                  { key: 'resumeParsing' as const, label: 'Resume Intelligence', desc: 'Extract structured skills, experience, and signals from resumes', icon: FileText, badge: null },
                  { key: 'interviewScheduling' as const, label: 'Interview Scheduling AI', desc: 'Automatically schedule interviews based on calendar availability', icon: Calendar, badge: 'Beta' },
                  { key: 'salaryBenchmark' as const, label: 'Salary Benchmarking', desc: 'Real-time salary data to optimize offer competitiveness', icon: DollarSign, badge: null },
                  { key: 'biasDetection' as const, label: 'Bias Detection', desc: 'Flag potential bias in job descriptions and evaluation criteria', icon: Shield, badge: 'New' }
                ].map((feature) => {
                  const Icon = feature.icon;
                  const isEnabled = aiFeatures[feature.key];
                  return (
                    <div key={feature.key} className="flex items-center justify-between px-6 py-5 hover:bg-neutral-50 transition-colors">
                      <div className="flex items-start gap-4">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${isEnabled ? 'bg-ai-50' : 'bg-neutral-100'}`}>
                          <Icon className={`w-4 h-4 ${isEnabled ? 'text-ai-600' : 'text-neutral-400'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-neutral-900">{feature.label}</p>
                            {feature.badge && (
                              <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                feature.badge === 'Beta' ? 'bg-warning-100 text-warning-700' :
                                feature.badge === 'New' ? 'bg-success-100 text-success-700' :
                                'bg-primary-100 text-primary-700'
                              }`}>
                                {feature.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-500 mt-0.5">{feature.desc}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setAiFeatures(prev => ({ ...prev, [feature.key]: !prev[feature.key] }))}
                        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ml-4 ${isEnabled ? 'bg-ai-500' : 'bg-neutral-300'}`}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${isEnabled ? 'left-5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* AI Config Sidebar */}
          <div className="space-y-5">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">AI Model Preferences</h3>
              <div className="space-y-3">
                {[
                  { label: 'Matching Engine', value: 'CareerAI Pro v3', icon: Zap },
                  { label: 'NLP Model', value: 'Language XL', icon: FileText },
                  { label: 'Ranking Algorithm', value: 'Adaptive ML v2', icon: TrendingUp }
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-neutral-500" />
                        <span className="text-xs text-neutral-600">{item.label}</span>
                      </div>
                      <span className="text-xs font-semibold text-neutral-900">{item.value}</span>
                    </div>
                  );
                })}
              </div>
              <button className="w-full mt-3 px-3 py-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium transition-colors">
                Configure Models
              </button>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Usage Breakdown</h3>
              <div className="space-y-3">
                {[
                  { label: 'Candidate Matching', value: 4820, color: 'bg-ai-500' },
                  { label: 'Resume Parsing', value: 2340, color: 'bg-primary-500' },
                  { label: 'Smart Search', value: 980, color: 'bg-secondary-500' },
                  { label: 'Recommendations', value: 402, color: 'bg-success-500' }
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-neutral-600">{item.label}</span>
                      <span className="font-semibold text-neutral-900">{item.value.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${(item.value / tenant.aiUsage) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-100 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-primary-600" />
                <h3 className="text-sm font-semibold text-neutral-900">AI Performance Score</h3>
              </div>
              <p className="text-4xl font-bold text-neutral-900 mb-1">92<span className="text-xl text-neutral-400">/100</span></p>
              <p className="text-xs text-success-600 font-medium mb-3">Excellent — Top 5% of customers</p>
              <div className="space-y-1.5">
                {[
                  { label: 'Match Accuracy', score: 94 },
                  { label: 'Time-to-Fill Reduction', score: 88 },
                  { label: 'Candidate Quality', score: 91 }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="text-neutral-600 w-36">{item.label}</span>
                    <div className="flex-1 h-1.5 bg-white rounded-full overflow-hidden">
                      <div className="h-full bg-primary-500 rounded-full" style={{ width: `${item.score}%` }} />
                    </div>
                    <span className="font-semibold text-neutral-900">{item.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
