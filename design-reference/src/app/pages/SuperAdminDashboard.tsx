import { useState } from 'react';
import {
  Users,
  Building2,
  Briefcase,
  DollarSign,
  Sparkles,
  TrendingUp,
  FileText,
  Award,
  Target,
  Brain,
  Zap,
  Globe,
  AlertTriangle,
  CheckCircle,
  Plus,
  Download,
  BarChart3,
  Activity
} from 'lucide-react';
import { MetricCard } from '../components/admin/MetricCard';
import { AIInsightPanel } from '../components/admin/AIInsightPanel';
import { LiveActivityFeed } from '../components/admin/LiveActivityFeed';
import { ChartWidget } from '../components/widgets/ChartWidget';
import { DataTable, Column } from '../components/DataTable';
import { QuickActionsWidget } from '../components/widgets/QuickActionsWidget';

export function SuperAdminDashboard() {
  const [userRole] = useState<'admin' | 'recruiter' | 'candidate'>('admin');

  // Platform Overview Data
  const platformMetrics = [
    { label: 'Total Candidates', value: '847,234', change: 18, icon: Users, iconColor: 'primary' as const },
    { label: 'Active Recruiters', value: '12,450', change: 12, icon: Users, iconColor: 'secondary' as const },
    { label: 'Tenants/Companies', value: '2,847', change: 24, icon: Building2, iconColor: 'ai' as const },
    { label: 'Active Jobs', value: '45,678', change: 8, icon: Briefcase, iconColor: 'success' as const },
    { label: 'Monthly Revenue', value: '$2.4M', change: 32, icon: DollarSign, iconColor: 'success' as const },
    { label: 'AI Applications', value: '156K', change: 45, icon: Sparkles, iconColor: 'ai' as const }
  ];

  // AI Intelligence Metrics
  const aiMetrics = [
    { label: 'AI Match Accuracy', value: '94.7%', change: 2.3, icon: Target, iconColor: 'ai' as const },
    { label: 'Resume Parsing', value: '98.2%', change: 1.5, icon: FileText, iconColor: 'primary' as const },
    { label: 'Auto Apply Success', value: '87.5%', change: 5.2, icon: Zap, iconColor: 'ai' as const },
    { label: 'AI Usage Rate', value: '92.1%', change: 8.7, icon: Brain, iconColor: 'secondary' as const }
  ];

  // Candidate Intelligence Data
  const candidateChartData = [
    { month: 'Jan', candidates: 720000, verified: 580000 },
    { month: 'Feb', candidates: 745000, verified: 610000 },
    { month: 'Mar', candidates: 780000, verified: 650000 },
    { month: 'Apr', candidates: 805000, verified: 690000 },
    { month: 'May', candidates: 830000, verified: 725000 },
    { month: 'Jun', candidates: 847234, verified: 750000 }
  ];

  // Job Ecosystem Data
  const jobFunnelData = [
    { stage: 'Jobs Posted', value: 45678, percentage: 100 },
    { stage: 'Applications', value: 456789, percentage: 89 },
    { stage: 'AI Matched', value: 234567, percentage: 51 },
    { stage: 'Interviews', value: 45678, percentage: 10 },
    { stage: 'Offers', value: 12345, percentage: 2.7 },
    { stage: 'Hired', value: 8976, percentage: 1.9 }
  ];

  // Live Activity Data
  const liveActivities = [
    {
      id: '1',
      type: 'ai_match' as const,
      title: 'AI Match Completed',
      description: '127 candidates matched for Senior Product Designer at Stripe',
      time: '2s ago',
      metadata: 'Match score: 92%'
    },
    {
      id: '2',
      type: 'subscription' as const,
      title: 'New Enterprise Subscription',
      description: 'Acme Corp upgraded to Enterprise plan',
      time: '45s ago',
      metadata: '$24,999/year'
    },
    {
      id: '3',
      type: 'candidate' as const,
      title: 'Candidate Verified',
      description: 'Sarah Chen completed skill verification',
      time: '1m ago',
      metadata: 'React, TypeScript, Node.js'
    },
    {
      id: '4',
      type: 'assessment' as const,
      title: 'IQ Assessment Completed',
      description: 'Michael Brown scored 142 on cognitive test',
      time: '2m ago',
      metadata: '98th percentile'
    },
    {
      id: '5',
      type: 'job' as const,
      title: 'Job Posted',
      description: 'Linear posted Staff Engineer position',
      time: '3m ago',
      metadata: 'Remote, $180k-$250k'
    },
    {
      id: '6',
      type: 'ai_match' as const,
      title: 'Auto Apply Success',
      description: '89 applications submitted via AI auto-apply',
      time: '5m ago',
      metadata: 'Success rate: 94%'
    },
    {
      id: '7',
      type: 'verification' as const,
      title: 'Resume Parsed',
      description: 'Emma Wilson uploaded resume - auto-parsed successfully',
      time: '7m ago',
      metadata: '15 skills extracted'
    },
    {
      id: '8',
      type: 'subscription' as const,
      title: 'Payment Received',
      description: 'TechStart Inc - Monthly subscription renewed',
      time: '12m ago',
      metadata: '$499/month'
    }
  ];

  // Top Companies Table
  const topCompaniesColumns: Column[] = [
    {
      key: 'company',
      label: 'Company',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-neutral-900">{value}</p>
            <p className="text-xs text-neutral-500">{row.industry}</p>
          </div>
        </div>
      )
    },
    {
      key: 'activeJobs',
      label: 'Active Jobs',
      sortable: true,
      align: 'center',
      render: (value) => (
        <span className="font-mono font-semibold text-neutral-900">{value}</span>
      )
    },
    {
      key: 'candidates',
      label: 'Candidates',
      sortable: true,
      align: 'center',
      render: (value) => (
        <span className="font-mono text-neutral-700">{value.toLocaleString()}</span>
      )
    },
    {
      key: 'hireRate',
      label: 'Hire Rate',
      sortable: true,
      align: 'center',
      render: (value) => (
        <span className="font-semibold text-success-700">{value}%</span>
      )
    },
    {
      key: 'revenue',
      label: 'Revenue',
      sortable: true,
      align: 'right',
      render: (value) => (
        <span className="font-mono font-semibold text-neutral-900">{value}</span>
      )
    },
    {
      key: 'plan',
      label: 'Plan',
      sortable: true,
      render: (value) => {
        const planStyles = {
          Enterprise: 'bg-primary-50 text-primary-700 border-primary-200',
          Business: 'bg-secondary-50 text-secondary-700 border-secondary-200',
          Starter: 'bg-neutral-100 text-neutral-700 border-neutral-200'
        };
        return (
          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${planStyles[value as keyof typeof planStyles]}`}>
            {value}
          </span>
        );
      }
    }
  ];

  const topCompaniesData = [
    { company: 'Stripe', industry: 'Fintech', activeJobs: 87, candidates: 12450, hireRate: 3.2, revenue: '$24,999', plan: 'Enterprise' },
    { company: 'Linear', industry: 'SaaS', activeJobs: 45, candidates: 8920, hireRate: 4.1, revenue: '$24,999', plan: 'Enterprise' },
    { company: 'Vercel', industry: 'Cloud', activeJobs: 62, candidates: 10340, hireRate: 2.9, revenue: '$24,999', plan: 'Enterprise' },
    { company: 'Notion', industry: 'Productivity', activeJobs: 73, candidates: 15230, hireRate: 3.7, revenue: '$24,999', plan: 'Enterprise' },
    { company: 'Anthropic', industry: 'AI', activeJobs: 54, candidates: 9870, hireRate: 2.5, revenue: '$9,999', plan: 'Business' },
    { company: 'OpenAI', industry: 'AI', activeJobs: 91, candidates: 18450, hireRate: 3.1, revenue: '$24,999', plan: 'Enterprise' },
    { company: 'HubSpot', industry: 'Marketing', activeJobs: 38, candidates: 7650, hireRate: 4.3, revenue: '$9,999', plan: 'Business' },
    { company: 'Figma', industry: 'Design', activeJobs: 56, candidates: 11200, hireRate: 3.5, revenue: '$24,999', plan: 'Enterprise' }
  ];

  // Quick Actions
  const quickActions = [
    {
      id: 'export-data',
      label: 'Export Analytics',
      description: 'Download platform metrics',
      icon: Download,
      onClick: () => console.log('Export'),
      color: 'primary' as const
    },
    {
      id: 'ai-report',
      label: 'Generate AI Report',
      description: 'AI-powered insights report',
      icon: Sparkles,
      onClick: () => console.log('AI Report'),
      color: 'ai' as const
    },
    {
      id: 'system-health',
      label: 'System Health Check',
      description: 'Run diagnostics',
      icon: Activity,
      onClick: () => console.log('Health'),
      color: 'success' as const
    }
  ];

  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-primary-600 to-ai-600 rounded-lg">
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-neutral-900">Super Admin Dashboard</h1>
                  <p className="text-neutral-600 mt-1">Global platform intelligence and control center</p>
                </div>
              </div>
            </div>

            {/* Section 1: Platform Overview Analytics */}
            <section className="mb-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-neutral-900">Platform Overview</h2>
                <button className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1">
                  <BarChart3 className="w-4 h-4" />
                  View Full Report
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {platformMetrics.map((metric, index) => (
                  <MetricCard
                    key={index}
                    label={metric.label}
                    value={metric.value}
                    change={metric.change}
                    icon={metric.icon}
                    iconColor={metric.iconColor}
                    compact
                  />
                ))}
              </div>
            </section>

            {/* Section 2: AI Intelligence Center */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-neutral-900 mb-4">AI Intelligence Center</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">
                {aiMetrics.map((metric, index) => (
                  <MetricCard
                    key={index}
                    label={metric.label}
                    value={metric.value}
                    change={metric.change}
                    icon={metric.icon}
                    iconColor={metric.iconColor}
                    compact
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <AIInsightPanel
                  title="AI Match Performance Exceeding Target"
                  description="AI matching algorithms are performing 12% above baseline with 94.7% accuracy across all job categories."
                  severity="success"
                  insights={[
                    { label: 'Accuracy', value: '94.7%', trend: 'up' },
                    { label: 'Precision', value: '91.2%', trend: 'up' },
                    { label: 'Speed', value: '2.3s', trend: 'up' },
                    { label: 'Satisfaction', value: '96%', trend: 'up' }
                  ]}
                  actionLabel="View AI Analytics"
                  onAction={() => console.log('AI Analytics')}
                />
                <AIInsightPanel
                  title="Resume Parsing Success Rate High"
                  description="98.2% of uploaded resumes are being parsed successfully with full data extraction."
                  severity="info"
                  insights={[
                    { label: 'Success Rate', value: '98.2%', trend: 'up' },
                    { label: 'Avg Fields', value: '47', trend: 'up' },
                    { label: 'Processing', value: '1.8s', trend: 'up' },
                    { label: 'Quality Score', value: '9.4/10', trend: 'neutral' }
                  ]}
                  actionLabel="View Parsing Logs"
                  onAction={() => console.log('Parsing')}
                />
              </div>
            </section>

            {/* Section 3: Candidate Intelligence Analytics */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-neutral-900 mb-4">Candidate Intelligence</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <ChartWidget
                    title="Candidate Growth & Verification"
                    subtitle="Total candidates vs verified profiles"
                    data={candidateChartData}
                    dataKey="candidates"
                    xAxisKey="month"
                    height={300}
                  />
                </div>
                <div className="space-y-4">
                  <div className="bg-white rounded-xl border border-neutral-200 p-5">
                    <h4 className="text-sm font-semibold text-neutral-900 mb-4">Profile Completion</h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-neutral-600">Complete (100%)</span>
                          <span className="font-semibold text-success-700">68%</span>
                        </div>
                        <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                          <div className="h-full bg-success-500 rounded-full" style={{ width: '68%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-neutral-600">Partial (50-99%)</span>
                          <span className="font-semibold text-warning-700">24%</span>
                        </div>
                        <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                          <div className="h-full bg-warning-500 rounded-full" style={{ width: '24%' }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-neutral-600">Incomplete (&lt;50%)</span>
                          <span className="font-semibold text-error-700">8%</span>
                        </div>
                        <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                          <div className="h-full bg-error-500 rounded-full" style={{ width: '8%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-neutral-200 p-5">
                    <h4 className="text-sm font-semibold text-neutral-900 mb-4">IQ Score Distribution</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-neutral-600">Superior (130+)</span>
                        <span className="text-sm font-semibold text-neutral-900">12%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-neutral-600">High Average (110-129)</span>
                        <span className="text-sm font-semibold text-neutral-900">34%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-neutral-600">Average (90-109)</span>
                        <span className="text-sm font-semibold text-neutral-900">42%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-neutral-600">Below Average (&lt;90)</span>
                        <span className="text-sm font-semibold text-neutral-900">12%</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-neutral-100">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-neutral-900">Average Score</span>
                        <span className="text-xl font-bold text-primary-600">107.4</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 4 & 5: Job Ecosystem & Top Companies */}
            <section className="mb-10">
              <h2 className="text-xl font-semibold text-neutral-900 mb-4">Job Ecosystem & Top Tenants</h2>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl border border-neutral-200 p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-5">Application Funnel</h3>
                  <div className="space-y-3">
                    {jobFunnelData.map((stage, index) => (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-sm font-medium text-neutral-700">{stage.stage}</span>
                          <span className="text-sm font-semibold text-neutral-900">
                            {stage.value.toLocaleString()} ({stage.percentage}%)
                          </span>
                        </div>
                        <div className="h-3 bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary-500 to-ai-500 rounded-full transition-all"
                            style={{ width: `${stage.percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 pt-5 border-t border-neutral-100">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-neutral-700">Conversion Rate</span>
                      <span className="text-2xl font-bold text-success-600">1.9%</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <DataTable
                    title="Top Performing Companies"
                    subtitle="Highest activity and revenue tenants"
                    columns={topCompaniesColumns}
                    data={topCompaniesData}
                    searchable={false}
                    pageSize={5}
                  />
                </div>
              </div>
            </section>

            {/* Section 6 & 7: Live Activity & Quick Actions */}
            <section className="mb-10">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <LiveActivityFeed activities={liveActivities} maxItems={8} />
                </div>
                <div className="space-y-6">
                  <QuickActionsWidget title="Admin Actions" actions={quickActions} />

                  {/* AI Alerts Panel */}
                  <div className="bg-white rounded-xl border border-neutral-200 p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">AI Alerts & Moderation</h3>
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 p-3 bg-warning-50 border border-warning-200 rounded-lg">
                        <AlertTriangle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-warning-900">Resume Flagged</p>
                          <p className="text-xs text-warning-700 mt-0.5">3 resumes flagged for review</p>
                        </div>
                        <button className="text-xs font-medium text-warning-700 hover:text-warning-800 flex-shrink-0">
                          Review
                        </button>
                      </div>

                      <div className="flex items-start gap-3 p-3 bg-success-50 border border-success-200 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-success-900">System Healthy</p>
                          <p className="text-xs text-success-700 mt-0.5">All services operational</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-3 bg-primary-50 border border-primary-200 rounded-lg">
                        <Sparkles className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary-900">AI Model Update</p>
                          <p className="text-xs text-primary-700 mt-0.5">New matching model deployed</p>
                        </div>
                        <button className="text-xs font-medium text-primary-700 hover:text-primary-800 flex-shrink-0">
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
  );
}
