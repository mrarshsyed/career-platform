import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import {
  ArrowLeft, Briefcase, Building2, MapPin, Globe, Calendar, Users,
  Edit2, Share2, Copy, Pause, X, ChevronRight, Sparkles, Target,
  Award, DollarSign, Clock, CheckCircle, AlertCircle, Info,
  TrendingUp, UserCheck, BarChart3, GitBranch, Shield, Brain,
  FileText, Activity, ExternalLink, MoreHorizontal, Zap, Star,
  ChevronDown, Search, Filter, ArrowUpRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { allJobs, jobStatusConfig, approvalStatusConfig, publishedStatusConfig, type Job } from '../data/jobs';

const tabs = [
  { id: 'overview', label: 'Overview', icon: Building2 },
  { id: 'requirements', label: 'Requirements', icon: Target },
  { id: 'matches', label: 'Candidate Matches', icon: Sparkles },
  { id: 'applicants', label: 'Applicants', icon: Users },
  { id: 'workflow', label: 'Workflow', icon: GitBranch },
  { id: 'team', label: 'Hiring Team', icon: UserCheck },
  { id: 'vendors', label: 'Vendors', icon: Building2 },
  { id: 'screening', label: 'Screening', icon: FileText },
  { id: 'ai-intelligence', label: 'AI Intelligence', icon: Brain },
  { id: 'activity', label: 'Activity', icon: Activity },
];

const mockApplicants = [
  { id: 1, name: 'Yui Yoshida', title: 'Senior Engineer @ Google', matchScore: 94, stage: 'Technical Interview', status: 'Shortlisted', source: 'LinkedIn', appliedDate: 'Jun 20, 2026', recruiter: 'Sarah Chen' },
  { id: 2, name: 'Carlos Mendez', title: 'Staff Engineer @ Meta', matchScore: 91, stage: 'Final Interview', status: 'In Progress', source: 'Referral', appliedDate: 'Jun 18, 2026', recruiter: 'Sarah Chen' },
  { id: 3, name: 'Aisha Rahman', title: 'Lead Developer @ Shopify', matchScore: 88, stage: 'Screening', status: 'New', source: 'Career Portal', appliedDate: 'Jun 22, 2026', recruiter: 'Jordan Lee' },
  { id: 4, name: 'Tom Nakamura', title: 'Principal Engineer @ Stripe', matchScore: 85, stage: 'Applied', status: 'New', source: 'AI Apply', appliedDate: 'Jun 23, 2026', recruiter: 'Sarah Chen' },
  { id: 5, name: 'Priya Sundaram', title: 'Senior SWE @ Airbnb', matchScore: 79, stage: 'Applied', status: 'Under Review', source: 'Indeed', appliedDate: 'Jun 19, 2026', recruiter: 'Marcus Williams' },
];

const mockActivity = [
  { id: 1, type: 'created', text: 'Job created by Sarah Chen', time: 'Jun 1, 2026 · 9:02 AM', icon: Briefcase, color: 'text-neutral-600 bg-neutral-100' },
  { id: 2, type: 'approved', text: 'Approved by Marcus Liu (Hiring Manager)', time: 'Jun 2, 2026 · 11:14 AM', icon: CheckCircle, color: 'text-success-600 bg-success-100' },
  { id: 3, type: 'published', text: 'Published to Candidate Portal + LinkedIn', time: 'Jun 3, 2026 · 9:00 AM', icon: Globe, color: 'text-primary-600 bg-primary-100' },
  { id: 4, type: 'team', text: 'Jordan Lee added as secondary recruiter', time: 'Jun 5, 2026 · 2:30 PM', icon: Users, color: 'text-secondary-600 bg-secondary-100' },
  { id: 5, type: 'ai', text: 'AI Matching enabled — 18 candidates automatically scored', time: 'Jun 3, 2026 · 9:01 AM', icon: Sparkles, color: 'text-ai-600 bg-ai-100' },
  { id: 6, type: 'apply', text: 'Carlos Mendez applied via Referral (Match: 91%)', time: 'Jun 18, 2026 · 3:22 PM', icon: UserCheck, color: 'text-success-600 bg-success-100' },
  { id: 7, type: 'stage', text: 'Carlos Mendez advanced to Final Interview', time: 'Jun 24, 2026 · 10:15 AM', icon: TrendingUp, color: 'text-warning-600 bg-warning-100' },
];

const funnelData = [
  { stage: 'Applied', count: 48 },
  { stage: 'Screened', count: 28 },
  { stage: 'Interview', count: 12 },
  { stage: 'Final', count: 6 },
  { stage: 'Offer', count: 2 },
];

const workflowStages = [
  { name: 'Applied', statuses: ['New', 'Under Review', 'Screened'], count: 14, color: 'bg-neutral-100 border-neutral-300' },
  { name: 'Screening', statuses: ['Phone Screen', 'Skills Assessment', 'Passed'], count: 8, color: 'bg-primary-100 border-primary-300' },
  { name: 'Technical Interview', statuses: ['Scheduled', 'Completed', 'Passed'], count: 6, color: 'bg-secondary-100 border-secondary-300' },
  { name: 'Final Interview', statuses: ['Panel Scheduled', 'Completed'], count: 4, color: 'bg-warning-100 border-warning-300' },
  { name: 'Offer', statuses: ['Extended', 'Negotiating', 'Accepted'], count: 2, color: 'bg-success-100 border-success-300' },
  { name: 'Hired', statuses: ['Onboarding'], count: 0, color: 'bg-success-200 border-success-400' },
];

const successAttributes = [
  { name: 'Problem Solving', importance: 'Critical' },
  { name: 'Analytical Thinking', importance: 'High' },
  { name: 'Communication', importance: 'High' },
];

const matchingWeights = [
  { factor: 'Skills', weight: 30 }, { factor: 'Experience', weight: 25 },
  { factor: 'Industry', weight: 15 }, { factor: 'Education', weight: 10 },
  { factor: 'Location', weight: 5 }, { factor: 'Certifications', weight: 5 },
  { factor: 'Languages', weight: 5 }, { factor: 'Assessments', weight: 5 },
];

export function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');

  const job: Job = (location.state as any)?.job ?? allJobs.find(j => j.id === id) ?? allJobs[0];

  const statusCfg = jobStatusConfig[job.status];
  const approvalCfg = approvalStatusConfig[job.approvalStatus];
  const publishedCfg = publishedStatusConfig[job.publishedStatus];

  const metricsRow = [
    { label: 'Openings', value: job.openings, icon: Briefcase, color: 'text-neutral-700 bg-neutral-100' },
    { label: 'Applicants', value: job.applicants, icon: Users, color: 'text-primary-700 bg-primary-100' },
    { label: 'Shortlisted', value: job.shortlisted, icon: Star, color: 'text-warning-700 bg-warning-100' },
    { label: 'Interviews', value: job.interviews, icon: UserCheck, color: 'text-secondary-700 bg-secondary-100' },
    { label: 'Offers', value: job.offers, icon: Award, color: 'text-success-700 bg-success-100' },
    { label: 'Hired', value: job.hired, icon: CheckCircle, color: 'text-success-700 bg-success-200' },
    { label: 'AI Matches', value: job.topMatchCandidates, icon: Sparkles, color: 'text-ai-700 bg-ai-100' },
    { label: 'Avg Match', value: `${job.avgMatchScore}%`, icon: Target, color: 'text-ai-700 bg-ai-50' },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-6 py-8">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <button onClick={() => navigate('/jobs')} className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-900 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Jobs
        </button>
        <ChevronRight className="w-4 h-4 text-neutral-300" />
        <span className="font-medium text-neutral-900">{job.title}</span>
      </div>

      {/* Hero Header */}
      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden mb-6 shadow-sm">
        <div className="h-1.5 bg-gradient-to-r from-primary-500 via-secondary-500 to-ai-500" />
        <div className="p-7">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center flex-shrink-0 shadow-sm border border-primary-100">
                <Briefcase className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1 flex-wrap">
                  <h1 className="text-2xl font-bold text-neutral-900">{job.title}</h1>
                  <span className="text-sm text-neutral-400 font-mono">{job.jobId}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-neutral-500 mb-3 flex-wrap">
                  <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" />{job.company}</span>
                  <span className="text-neutral-300">·</span>
                  <span>{job.department}</span>
                  <span className="text-neutral-300">·</span>
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{job.city}, {job.country}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                    job.workplaceType === 'remote' ? 'bg-success-100 text-success-700' :
                    job.workplaceType === 'hybrid' ? 'bg-primary-100 text-primary-700' :
                    'bg-neutral-100 text-neutral-600'
                  }`}>{job.workplaceType}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${statusCfg.bg} ${statusCfg.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />{statusCfg.label}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${approvalCfg.bg} ${approvalCfg.text}`}>{approvalCfg.label}</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${publishedCfg.bg} ${publishedCfg.text}`}>{publishedCfg.label}</span>
                  {job.aiMatchingStatus === 'enabled' && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-ai-100 text-ai-700">
                      <Sparkles className="w-3 h-3" />AI Matching On
                    </span>
                  )}
                  <span className="text-neutral-300 text-xs">·</span>
                  <span className="text-xs text-neutral-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />Closes {job.closingDate}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <Share2 className="w-4 h-4" />Share
              </button>
              <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <Copy className="w-4 h-4" />Clone
              </button>
              <button className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                <MoreHorizontal className="w-4 h-4" />More
              </button>
              <button
                onClick={() => setActiveTab('applicants')}
                className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors"
              >
                <Users className="w-4 h-4" />View Applicants
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors shadow-sm">
                <Edit2 className="w-4 h-4" />Edit Job
              </button>
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-8 gap-3">
            {metricsRow.map((m, i) => {
              const Icon = m.icon;
              return (
                <div key={i} className="flex items-center gap-2.5 p-3 bg-neutral-50 rounded-xl">
                  <div className={`w-8 h-8 rounded-lg ${m.color} flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-neutral-900 leading-none">{m.value}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{m.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-0.5 bg-white border border-neutral-200 rounded-xl p-1 mb-6 overflow-x-auto shadow-sm">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium text-xs whitespace-nowrap transition-all ${
                isActive ? 'bg-primary-600 text-white shadow-sm' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Overview Tab ── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-base font-semibold text-neutral-900 mb-4">Job Description</h3>
              <div className="space-y-4 text-sm text-neutral-700 leading-relaxed">
                <div>
                  <h4 className="font-semibold text-neutral-900 mb-1.5">Job Summary</h4>
                  <p>We are looking for a Senior Software Engineer to join our core platform team. You will design, build, and maintain high-performance systems that process billions of transactions. This is a high-impact role with direct influence on architectural decisions and team culture.</p>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-900 mb-1.5">Key Responsibilities</h4>
                  <ul className="space-y-1 list-disc list-inside text-neutral-600">
                    <li>Design and implement scalable backend services in TypeScript / Node.js</li>
                    <li>Own critical infrastructure components end-to-end</li>
                    <li>Collaborate with product and design teams to define and ship features</li>
                    <li>Mentor junior engineers and contribute to engineering culture</li>
                    <li>Drive technical roadmap discussions and architectural reviews</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-900 mb-1.5">Requirements</h4>
                  <ul className="space-y-1 list-disc list-inside text-neutral-600">
                    <li>5+ years of professional software engineering experience</li>
                    <li>Expert-level proficiency in TypeScript and React</li>
                    <li>Strong understanding of distributed systems and APIs</li>
                    <li>Experience working in high-growth, fast-paced environments</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-base font-semibold text-neutral-900 mb-4">Hiring Funnel</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={funnelData} layout="vertical" margin={{ left: 20, right: 20, top: 4, bottom: 4 }}>
                  <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#f1f0ef" horizontal={false} />
                  <XAxis key="xaxis" type="number" stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis key="yaxis" type="category" dataKey="stage" stroke="#a8a29e" fontSize={12} tickLine={false} axisLine={false} width={80} />
                  <Tooltip key="tooltip" contentStyle={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar key="bar" dataKey="count" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Job Details</h3>
              <div className="space-y-3">
                {[
                  { icon: Building2, label: 'Company', value: job.company },
                  { icon: Users, label: 'Department', value: job.department },
                  { icon: MapPin, label: 'Location', value: `${job.city}, ${job.country}` },
                  { icon: Globe, label: 'Workplace', value: job.workplaceType.charAt(0).toUpperCase() + job.workplaceType.slice(1) },
                  { icon: Briefcase, label: 'Job Type', value: job.jobType.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase()) },
                  { icon: TrendingUp, label: 'Seniority', value: job.seniority.charAt(0).toUpperCase() + job.seniority.slice(1) },
                  { icon: Calendar, label: 'Created', value: job.createdDate },
                  { icon: Clock, label: 'Closing', value: job.closingDate },
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} className="flex items-start gap-2.5">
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

            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-3">Compensation</h3>
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-2xl font-bold text-neutral-900">${(job.salaryMin / 1000).toFixed(0)}k</span>
                <span className="text-neutral-400">–</span>
                <span className="text-2xl font-bold text-neutral-900">${(job.salaryMax / 1000).toFixed(0)}k</span>
                <span className="text-sm text-neutral-500 ml-1">{job.currency} / year</span>
              </div>
              <p className="text-xs text-neutral-400">Internal Only · Benefits included</p>
            </div>

            <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-100 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-ai-600" />
                <h3 className="text-sm font-semibold text-neutral-900">AI Quick Summary</h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Top match score</span>
                  <span className="font-bold text-ai-700">94%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Avg candidate match</span>
                  <span className="font-bold text-neutral-900">{job.avgMatchScore}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Est. qualified pool</span>
                  <span className="font-bold text-neutral-900">~2,400</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Time to fill (predicted)</span>
                  <span className="font-bold text-neutral-900">32 days</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Requirements Tab ── */}
      {activeTab === 'requirements' && (
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-base font-semibold text-neutral-900 mb-4">Must-Have Skills</h3>
              <div className="space-y-2">
                {job.skills.filter(s => s.type === 'must-have').map((sk, i) => (
                  <div key={i} className="flex items-center gap-3 p-3.5 bg-error-50 border border-error-100 rounded-xl">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">{sk.name}</span>
                        <span className="px-2 py-0.5 bg-error-100 text-error-700 rounded-full text-xs font-medium">Must Have</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${sk.proficiency === 'expert' ? 'bg-error-200 text-error-800' : sk.proficiency === 'advanced' ? 'bg-warning-100 text-warning-800' : 'bg-neutral-100 text-neutral-600'}`}>
                      {sk.proficiency.charAt(0).toUpperCase() + sk.proficiency.slice(1)}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      sk.importance === 'critical' ? 'bg-error-100 text-error-700' :
                      sk.importance === 'high' ? 'bg-warning-100 text-warning-700' :
                      'bg-primary-100 text-primary-700'
                    }`}>
                      {sk.importance.charAt(0).toUpperCase() + sk.importance.slice(1)}
                    </span>
                    {sk.yearsRequired && <span className="text-xs text-neutral-500">{sk.yearsRequired}+ yrs</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-base font-semibold text-neutral-900 mb-4">Preferred Skills</h3>
              <div className="space-y-2">
                {job.skills.filter(s => s.type === 'preferred').map((sk, i) => (
                  <div key={i} className="flex items-center gap-3 p-3.5 bg-neutral-50 border border-neutral-200 rounded-xl">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">{sk.name}</span>
                        <span className="px-2 py-0.5 bg-neutral-200 text-neutral-600 rounded-full text-xs font-medium">Preferred</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-neutral-100 text-neutral-600">
                      {sk.proficiency.charAt(0).toUpperCase() + sk.proficiency.slice(1)}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      sk.importance === 'high' ? 'bg-warning-100 text-warning-700' :
                      sk.importance === 'medium' ? 'bg-primary-100 text-primary-700' : 'bg-neutral-100 text-neutral-600'
                    }`}>
                      {sk.importance.charAt(0).toUpperCase() + sk.importance.slice(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-5">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Experience & Education</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-neutral-400 mt-0.5" />
                  <div><p className="text-xs text-neutral-400">Experience</p><p className="text-sm font-medium text-neutral-900">{job.minExperience}–{job.maxExperience} years</p></div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-neutral-400 mt-0.5" />
                  <div><p className="text-xs text-neutral-400">Education</p><p className="text-sm font-medium text-neutral-900">Bachelor's degree minimum</p></div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-neutral-400 mt-0.5" />
                  <div><p className="text-xs text-neutral-400">Certifications</p><p className="text-sm font-medium text-neutral-900">AWS Solutions Architect (preferred)</p></div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Globe className="w-4 h-4 text-neutral-400 mt-0.5" />
                  <div><p className="text-xs text-neutral-400">Languages</p><p className="text-sm font-medium text-neutral-900">English — Professional (required)</p></div>
                </div>
              </div>
            </div>
            <div className="bg-error-50 border border-error-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-error-600" />
                <h3 className="text-sm font-semibold text-neutral-900">Hard Requirements</h3>
              </div>
              <div className="space-y-2">
                {['Minimum 3+ years TypeScript experience', 'Must be legally authorized to work in the US'].map((req, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-error-700">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    {req}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Candidate Matches Tab ── */}
      {activeTab === 'matches' && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'AI-Scored Candidates', value: job.topMatchCandidates, icon: Sparkles, color: 'text-ai-600 bg-ai-50' },
              { label: 'Average Match Score', value: `${job.avgMatchScore}%`, icon: Target, color: 'text-primary-600 bg-primary-50' },
              { label: 'Top Match Score', value: '94%', icon: Star, color: 'text-success-600 bg-success-50' },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center`}><Icon className="w-5 h-5" /></div>
                  <div><p className="text-2xl font-bold text-neutral-900">{stat.value}</p><p className="text-sm text-neutral-500">{stat.label}</p></div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            {mockApplicants.filter(a => a.matchScore >= 80).map(candidate => (
              <div key={candidate.id} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary-700">{candidate.name.split(' ').map(n => n[0]).join('')}</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">{candidate.name}</p>
                      <p className="text-xs text-neutral-500">{candidate.title}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold text-ai-700">{candidate.matchScore}%</p>
                      <p className="text-xs text-neutral-400">AI match</p>
                    </div>
                    <div className="w-24 h-2 bg-neutral-200 rounded-full overflow-hidden">
                      <div className="h-full bg-ai-500 rounded-full" style={{ width: `${candidate.matchScore}%` }} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-neutral-500">{candidate.stage}</span>
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 rounded-lg text-xs font-medium transition-colors">
                        <ExternalLink className="w-3.5 h-3.5" />
                        View Profile
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6 mt-4 pt-3 border-t border-neutral-100 text-xs text-neutral-500">
                  <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-success-500" />Skills: Strong match</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-success-500" />Experience: 6 years (above minimum)</span>
                  <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 text-warning-500" />Location: Relocation required</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Applicants Tab ── */}
      {activeTab === 'applicants' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input placeholder="Search applicants..." className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <button className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-700 hover:bg-neutral-50 transition-colors font-medium">
              <Filter className="w-4 h-4" />Filters
            </button>
            <p className="text-sm text-neutral-500 ml-auto">{job.applicants} total applicants</p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-neutral-50 border-b border-neutral-200">
              <div className="grid grid-cols-12 gap-4 text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                <div className="col-span-3">Candidate</div>
                <div className="col-span-2">AI Match</div>
                <div className="col-span-2">Stage</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-1">Source</div>
                <div className="col-span-2">Applied</div>
                <div className="col-span-1">Actions</div>
              </div>
            </div>
            <div className="divide-y divide-neutral-100">
              {mockApplicants.map(a => (
                <div key={a.id} className="px-5 py-4 hover:bg-neutral-50 transition-colors">
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary-700">{a.name.split(' ').map(n => n[0]).join('')}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">{a.name}</p>
                        <p className="text-xs text-neutral-400 truncate">{a.title}</p>
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-ai-700">{a.matchScore}%</span>
                        <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden max-w-16">
                          <div className="h-full bg-ai-500 rounded-full" style={{ width: `${a.matchScore}%` }} />
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 text-sm text-neutral-700">{a.stage}</div>
                    <div className="col-span-1">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        a.status === 'Shortlisted' ? 'bg-success-100 text-success-700' :
                        a.status === 'In Progress' ? 'bg-warning-100 text-warning-700' :
                        'bg-neutral-100 text-neutral-600'
                      }`}>{a.status}</span>
                    </div>
                    <div className="col-span-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.source === 'AI Apply' ? 'bg-ai-100 text-ai-700' : 'bg-neutral-100 text-neutral-600'}`}>{a.source}</span>
                    </div>
                    <div className="col-span-2 text-xs text-neutral-500">{a.appliedDate}</div>
                    <div className="col-span-1">
                      <button className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors">
                        <ExternalLink className="w-4 h-4 text-neutral-400" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Workflow Tab ── */}
      {activeTab === 'workflow' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-neutral-900">Standard Engineering Workflow</h3>
              <span className="text-sm text-neutral-500">{job.applicants} total candidates</span>
            </div>
            <div className="flex items-start gap-4 overflow-x-auto pb-2">
              {workflowStages.map((stage, i) => (
                <div key={stage.name} className="flex items-start gap-3 flex-shrink-0">
                  <div className={`min-w-48 border-2 rounded-xl p-4 ${stage.color}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold text-neutral-900">{stage.name}</span>
                      <span className="text-lg font-bold text-neutral-900">{stage.count}</span>
                    </div>
                    <div className="space-y-1">
                      {stage.statuses.map(s => (
                        <div key={s} className="text-xs text-neutral-500 py-0.5 px-2 bg-white/60 rounded-md">{s}</div>
                      ))}
                    </div>
                  </div>
                  {i < workflowStages.length - 1 && <ChevronRight className="w-5 h-5 text-neutral-300 mt-6 flex-shrink-0" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Hiring Team Tab ── */}
      {activeTab === 'team' && (
        <div className="grid grid-cols-2 gap-5">
          {[
            { role: 'Lead Recruiter', name: job.recruiter, avatar: job.recruiter.split(' ').map(n => n[0]).join(''), since: job.createdDate, color: 'bg-primary-100 text-primary-700' },
            { role: 'Hiring Manager', name: job.hiringManager, avatar: job.hiringManager.split(' ').map(n => n[0]).join(''), since: job.createdDate, color: 'bg-secondary-100 text-secondary-700' },
            { role: 'Secondary Recruiter', name: 'Jordan Lee', avatar: 'JL', since: 'Jun 5, 2026', color: 'bg-warning-100 text-warning-700' },
          ].map(m => (
            <div key={m.name} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
              <div className={`w-11 h-11 rounded-full ${m.color} flex items-center justify-center font-semibold text-sm flex-shrink-0`}>{m.avatar}</div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900">{m.name}</p>
                <p className="text-xs text-neutral-500">{m.role}</p>
                <p className="text-xs text-neutral-400 mt-0.5">Since {m.since}</p>
              </div>
              <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                <ExternalLink className="w-4 h-4 text-neutral-400" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ── Vendors Tab ── */}
      {activeTab === 'vendors' && (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-neutral-400" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">No vendors assigned</h3>
            <p className="text-neutral-500 text-sm mb-5">Assign recruitment agencies or staffing vendors to expand your candidate reach for this job.</p>
            <button className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium text-sm transition-colors">Assign Vendor</button>
          </div>
        </div>
      )}

      {/* ── Screening Tab ── */}
      {activeTab === 'screening' && (
        <div className="space-y-5">
          <div className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-neutral-900">Pre-Screening Questionnaire</h3>
              <span className="px-3 py-1 bg-success-100 text-success-700 rounded-full text-xs font-semibold">Active</span>
            </div>
            <p className="text-sm text-neutral-600 mb-4">Standard Software Engineer Questionnaire · 8 questions</p>
            <div className="space-y-2">
              {['Are you legally authorized to work in the United States?', 'Do you have 3+ years of TypeScript experience?', 'What is your current notice period?', 'Are you comfortable working in a fully remote environment?'].map((q, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-neutral-50 rounded-lg">
                  <span className="text-xs font-bold text-neutral-400 mt-0.5 w-5 flex-shrink-0">{i + 1}.</span>
                  <p className="text-sm text-neutral-700">{q}</p>
                </div>
              ))}
              <p className="text-xs text-neutral-400 pl-8">+ 4 more questions</p>
            </div>
          </div>
          <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Assessments</h3>
            <p className="text-xs text-neutral-500">Skill and cognitive assessments module coming soon. Assessment integration will be available in the next platform release.</p>
          </div>
        </div>
      )}

      {/* ── AI Intelligence Tab ── */}
      {activeTab === 'ai-intelligence' && (
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-5">
            <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-5 h-5 text-ai-600" />
                <h3 className="text-base font-semibold text-neutral-900">Job Quality</h3>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-4xl font-bold text-neutral-900">82</span>
                <span className="text-neutral-400">/100</span>
                <span className="text-sm text-warning-600 font-medium ml-1">Good</span>
              </div>
              <div className="space-y-1.5">
                {[
                  { text: 'Skills structure is AI-ready', ok: true },
                  { text: 'Salary visibility is set to Internal', ok: false },
                  { text: 'Hard requirements defined', ok: true },
                  { text: 'Benefits section could be richer', ok: false },
                ].map((item, i) => (
                  <div key={i} className={`flex items-center gap-2 text-xs ${item.ok ? 'text-success-700' : 'text-warning-700'}`}>
                    {item.ok ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                    {item.text}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">AI Hiring Blueprint</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-neutral-500 mb-2">Success Attributes</p>
                  <div className="flex flex-wrap gap-2">
                    {successAttributes.map(a => (
                      <span key={a.name} className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        a.importance === 'Critical' ? 'bg-error-100 text-error-700' :
                        a.importance === 'High' ? 'bg-warning-100 text-warning-700' :
                        'bg-primary-100 text-primary-700'
                      }`}>{a.name} · {a.importance}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-neutral-500 mb-2">Matching Weights</p>
                  <div className="space-y-2">
                    {matchingWeights.slice(0, 4).map(f => (
                      <div key={f.factor} className="flex items-center gap-2 text-xs">
                        <span className="text-neutral-600 w-32">{f.factor}</span>
                        <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-500 rounded-full" style={{ width: `${f.weight * 2}%` }} />
                        </div>
                        <span className="font-semibold text-neutral-900">{f.weight}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Candidate Market Insights</h3>
              <div className="space-y-3">
                {[
                  { label: 'Est. qualified pool (global)', value: '~24,000' },
                  { label: 'Active seekers with skills', value: '~2,400' },
                  { label: 'Avg. salary expectation', value: '$165k–$200k' },
                  { label: 'Common skills in pool', value: 'TypeScript, React, AWS' },
                  { label: 'Top sourcing channels', value: 'LinkedIn, GitHub, Referrals' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-neutral-100 last:border-0 text-sm">
                    <span className="text-neutral-600">{item.label}</span>
                    <span className="font-semibold text-neutral-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">AI Configuration</h3>
              <div className="space-y-3">
                {[
                  { label: 'AI Matching', value: job.aiMatchingStatus === 'enabled' ? 'Enabled' : 'Disabled', ok: job.aiMatchingStatus === 'enabled' },
                  { label: 'Minimum Match Score', value: '70%', ok: true },
                  { label: 'AI Apply', value: 'Accepted', ok: true },
                  { label: 'Auto-shortlisting', value: 'Disabled', ok: false },
                  { label: 'Match Explanations', value: 'Required', ok: true },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-600">{item.label}</span>
                    <span className={`font-semibold ${item.ok ? 'text-success-700' : 'text-neutral-500'}`}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Activity Tab ── */}
      {activeTab === 'activity' && (
        <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-100">
            <h3 className="text-base font-semibold text-neutral-900">Job Activity Timeline</h3>
          </div>
          <div className="divide-y divide-neutral-100">
            {mockActivity.map(item => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start gap-4 px-6 py-4 hover:bg-neutral-50 transition-colors">
                  <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-neutral-800">{item.text}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">{item.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
