import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  Clock,
  DollarSign,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  Share2,
  Bot,
  TrendingUp,
  Users,
  Star,
  Calendar,
  Zap,
  Shield,
  GraduationCap,
  Globe,
  Heart,
  Award,
} from 'lucide-react';

// ─── Circular Progress SVG ────────────────────────────────────────────────────

function CircularProgress({
  percent,
  size = 140,
  strokeWidth = 8,
  textSize = 'text-3xl',
  label,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  textSize?: string;
  label?: string;
}) {
  const r = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (percent / 100) * circumference;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="url(#progressGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${offset}`}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
        <defs>
          <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        style={{ transform: 'none' }}
      >
        <span className={`${textSize} font-bold text-neutral-900`}>{percent}%</span>
        {label && <span className="text-xs text-neutral-500 mt-0.5">{label}</span>}
      </div>
    </div>
  );
}

// ─── Score Bar ────────────────────────────────────────────────────────────────

function ScoreBar({
  label,
  percent,
  color,
}: {
  label: string;
  percent: number;
  color: 'success' | 'primary' | 'warning';
}) {
  const barColor =
    color === 'success'
      ? 'bg-success-500'
      : color === 'warning'
      ? 'bg-warning-500'
      : 'bg-primary-500';

  const textColor =
    color === 'success'
      ? 'text-success-600'
      : color === 'warning'
      ? 'text-warning-600'
      : 'text-primary-600';

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-neutral-600 w-44 shrink-0">{label}</span>
      <div className="flex-1 bg-neutral-100 rounded-full h-2">
        <div
          className={`${barColor} h-2 rounded-full transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className={`text-sm font-semibold ${textColor} w-10 text-right shrink-0`}>
        {percent}%
      </span>
    </div>
  );
}

// ─── Tab Button ───────────────────────────────────────────────────────────────

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
        active
          ? 'bg-primary-600 text-white shadow-sm'
          : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
      }`}
    >
      {label}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CandidateOpportunityDetail() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'responsibilities' | 'requirements' | 'benefits'
  >('overview');
  const [saved, setSaved] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-5xl mx-auto px-6 py-8">

        {/* Back Button */}
        <button
          onClick={() => navigate('/candidate/opportunities')}
          className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Opportunities
        </button>

        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* ──────────── LEFT COLUMN ──────────── */}
          <div className="flex-1 min-w-0 space-y-6">

            {/* 1. Job Header Card */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">

              {/* Top row: avatar + title info */}
              <div className="flex items-start gap-4">
                {/* Company avatar */}
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-md">
                  ST
                </div>

                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-neutral-900 leading-tight">
                    Senior Product Manager — Platform
                  </h1>
                  <p className="text-base font-medium text-neutral-700 mt-0.5">Stripe</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-600 bg-neutral-100 rounded-full px-3 py-1">
                      <MapPin className="w-3 h-3" /> Dubai, UAE (Hybrid)
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-600 bg-neutral-100 rounded-full px-3 py-1">
                      <Globe className="w-3 h-3" /> Hybrid
                    </span>
                  </div>
                </div>
              </div>

              {/* Second row: meta info */}
              <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-neutral-100 text-sm text-neutral-600">
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-neutral-400" />
                  Full-time
                </span>
                <span className="flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-neutral-400" />
                  AED 38,000 – 48,000 / month
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-neutral-400" />
                  Posted 3 days ago
                </span>
              </div>

              {/* Badges row */}
              <div className="flex flex-wrap gap-2 mt-4">
                <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white text-sm font-semibold px-4 py-1.5 rounded-full shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                  94% Match
                </span>
                <span className="inline-flex items-center gap-1.5 bg-success-50 text-success-600 text-sm font-semibold px-4 py-1.5 rounded-full border border-success-100">
                  <TrendingUp className="w-3.5 h-3.5" />
                  High Career Growth
                </span>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3 mt-5">
                <button onClick={() => navigate('/candidate/apply')} className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold rounded-xl shadow-sm hover:from-primary-700 hover:to-primary-800 transition-all text-sm">
                  Apply Now
                </button>
                <button
                  onClick={() => setSaved(!saved)}
                  className="flex items-center gap-2 px-5 py-2.5 border border-neutral-200 text-neutral-700 font-medium rounded-xl hover:bg-neutral-50 transition-all text-sm"
                >
                  {saved ? (
                    <BookmarkCheck className="w-4 h-4 text-primary-600" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  {saved ? 'Saved' : 'Save Job'}
                </button>
                <button className="p-2.5 border border-neutral-200 text-neutral-600 rounded-xl hover:bg-neutral-50 transition-all">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2. AI Match Section */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">

              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary-600" />
                  <h2 className="text-base font-bold text-neutral-900">Your AI Match Analysis</h2>
                </div>
                <span className="bg-gradient-to-r from-primary-600 to-primary-700 text-white text-xs font-bold px-3 py-1 rounded-full">
                  94% Overall Match
                </span>
              </div>

              {/* Big score circle */}
              <div className="flex justify-center mb-6">
                <CircularProgress percent={94} size={140} strokeWidth={8} textSize="text-3xl" label="Match" />
              </div>

              {/* 6 dimension bars */}
              <div className="space-y-3">
                <ScoreBar label="Experience Match" percent={98} color="success" />
                <ScoreBar label="Skills Match" percent={89} color="primary" />
                <ScoreBar label="Education Match" percent={100} color="success" />
                <ScoreBar label="Industry Match" percent={95} color="success" />
                <ScoreBar label="Location Match" percent={100} color="success" />
                <ScoreBar label="Assessment Alignment" percent={76} color="warning" />
              </div>

              {/* Why you match */}
              <div className="mt-6 pt-5 border-t border-neutral-100">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
                  Why You Match
                </p>
                <ul className="space-y-2">
                  {[
                    '7 years of relevant product management experience',
                    '8 of 10 required technical skills matched',
                    'Fintech industry background highly relevant',
                    "Bachelor's degree requirement satisfied",
                    'Hybrid work preference aligned',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-neutral-700">
                      <CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* What may hurt */}
              <div className="mt-5 pt-5 border-t border-neutral-100">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
                  What May Hurt Your Chances
                </p>
                <ul className="space-y-2">
                  {[
                    'AWS experience not verified',
                    'Leadership experience below preferred 5+ years',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-neutral-700">
                      <AlertTriangle className="w-4 h-4 text-warning-500 mt-0.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* How to improve */}
              <div className="mt-5 pt-5 border-t border-neutral-100">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
                  How to Improve Your Chances
                </p>
                <div className="space-y-3">
                  {[
                    {
                      title: 'Complete AWS Assessment',
                      desc: 'Verify your cloud skills to strengthen your application.',
                      cta: 'Take Assessment',
                      variant: 'primary',
                    },
                    {
                      title: 'Add leadership achievements to profile',
                      desc: 'Highlight team lead or cross-functional project experience.',
                      cta: 'Update Profile',
                      variant: 'outline',
                    },
                    {
                      title: 'Optimize resume for this role',
                      desc: 'Tailor keywords and outcomes to match the job description.',
                      cta: 'Optimize Resume',
                      variant: 'outline',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-3 p-4 bg-neutral-50 rounded-xl border border-neutral-100"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-neutral-900">{item.title}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                          item.variant === 'primary'
                            ? 'bg-primary-600 text-white hover:bg-primary-700'
                            : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        {item.cta}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Should I Apply? AI Section */}
            <div className="bg-gradient-to-br from-ai-50 to-primary-50 rounded-2xl border border-ai-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="w-5 h-5 text-ai-600" />
                <h2 className="text-base font-bold text-neutral-900">AI Recommendation</h2>
              </div>

              {/* Big verdict */}
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-6 h-6 text-success-500" />
                <span className="text-xl font-bold text-success-600">Strong Opportunity</span>
              </div>
              <p className="text-sm text-neutral-700 mb-5 leading-relaxed">
                You meet all mandatory requirements and most preferred qualifications. Your fintech
                background is a strong differentiator for this role.
              </p>

              {/* 3 info rows */}
              <div className="space-y-3 mb-5">
                {[
                  {
                    icon: <CheckCircle2 className="w-4 h-4 text-success-500" />,
                    label: 'Why',
                    value: 'Strong skills match with relevant industry experience',
                  },
                  {
                    icon: <TrendingUp className="w-4 h-4 text-primary-500" />,
                    label: 'Career Benefit',
                    value: 'Aligns with your target role trajectory. +15% salary potential.',
                  },
                  {
                    icon: <AlertTriangle className="w-4 h-4 text-warning-500" />,
                    label: 'Potential Risk',
                    value: 'AWS gap is preferred not mandatory — manageable',
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 shrink-0">{row.icon}</span>
                    <span className="font-semibold text-neutral-700 w-28 shrink-0">{row.label}</span>
                    <span className="text-neutral-600">{row.value}</span>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <div className="flex flex-wrap gap-3">
                <button onClick={() => navigate('/candidate/apply')} className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold rounded-xl shadow-sm hover:from-primary-700 hover:to-primary-800 transition-all text-sm">
                  Apply Now
                </button>
                <button onClick={() => navigate('/candidate/resume')} className="flex-1 sm:flex-none px-5 py-2.5 border border-primary-200 text-primary-700 font-medium rounded-xl hover:bg-primary-50 transition-all text-sm">
                  Improve My Chances
                </button>
              </div>
            </div>

            {/* 4. Opportunity Readiness */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-neutral-900">Opportunity Readiness</h2>
              <p className="text-sm text-neutral-500 mt-0.5">How ready are you to WIN this role?</p>

              {/* Two scores */}
              <div className="flex justify-around my-6">
                <div className="text-center">
                  <CircularProgress percent={94} size={100} strokeWidth={7} textSize="text-2xl" />
                  <p className="text-xs font-semibold text-neutral-600 mt-2">Job Match</p>
                </div>
                <div className="w-px bg-neutral-200 mx-2" />
                <div className="text-center">
                  <CircularProgress percent={71} size={100} strokeWidth={7} textSize="text-2xl" />
                  <p className="text-xs font-semibold text-neutral-600 mt-2">Opportunity Readiness</p>
                </div>
              </div>

              {/* Gap explanation */}
              <p className="text-sm text-neutral-600 mb-4">
                Your match is strong, but your readiness score is lower because:
              </p>

              {/* Readiness items */}
              <div className="space-y-4">
                {[
                  {
                    label: 'Resume Optimization',
                    percent: 60,
                    note: 'Not yet optimized for this role',
                    color: 'warning',
                  },
                  {
                    label: 'Assessment Completeness',
                    percent: 76,
                    note: 'AWS assessment missing',
                    color: 'warning',
                  },
                  {
                    label: 'Interview Readiness',
                    percent: 65,
                    note: 'No recent practice for this role type',
                    color: 'warning',
                  },
                  {
                    label: 'Profile Completeness',
                    percent: 87,
                    note: 'Missing verified AWS capability',
                    color: 'primary',
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-neutral-700">{item.label}</span>
                      <span
                        className={`text-sm font-semibold ${
                          item.color === 'warning' ? 'text-warning-600' : 'text-primary-600'
                        }`}
                      >
                        {item.percent}%
                      </span>
                    </div>
                    <div className="bg-neutral-100 rounded-full h-2 mb-1">
                      <div
                        className={`h-2 rounded-full ${
                          item.color === 'warning' ? 'bg-warning-500' : 'bg-primary-500'
                        }`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <p className="text-xs text-neutral-500">{item.note}</p>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <button className="w-full mt-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold rounded-xl shadow-sm hover:from-primary-700 hover:to-primary-800 transition-all text-sm">
                Improve My Readiness
              </button>

              {/* Quick action chips */}
              <div className="flex flex-wrap gap-2 mt-3">
                {['Optimize Resume', 'Take Assessment', 'Practice Interview', 'Update Profile'].map(
                  (chip) => (
                    <button
                      key={chip}
                      className="text-xs font-medium px-3 py-1.5 border border-neutral-200 text-neutral-600 rounded-full hover:bg-neutral-50 hover:border-primary-200 hover:text-primary-600 transition-all"
                    >
                      {chip}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* 5. Job Description */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-neutral-900 mb-4">Job Description</h2>

              {/* Tab pills */}
              <div className="flex flex-wrap gap-1 p-1 bg-neutral-100 rounded-xl mb-6 w-fit">
                {(
                  [
                    ['overview', 'Overview'],
                    ['responsibilities', 'Responsibilities'],
                    ['requirements', 'Requirements'],
                    ['benefits', 'Benefits'],
                  ] as [typeof activeTab, string][]
                ).map(([key, label]) => (
                  <TabButton
                    key={key}
                    label={label}
                    active={activeTab === key}
                    onClick={() => setActiveTab(key)}
                  />
                ))}
              </div>

              {/* Tab content */}
              {activeTab === 'overview' && (
                <div className="space-y-4 text-sm text-neutral-700 leading-relaxed">
                  <p>
                    <span className="font-semibold text-neutral-900">About Stripe: </span>
                    Stripe is a financial infrastructure platform for businesses. Millions of companies —
                    from the world's largest enterprises to the most ambitious startups — use Stripe to
                    accept payments, grow their revenue, and accelerate new business opportunities.
                    Headquartered in San Francisco and Dublin, the company aims to increase the GDP of
                    the internet.
                  </p>
                  <p>
                    <span className="font-semibold text-neutral-900">Role Summary: </span>
                    We are looking for a Senior Product Manager to lead our Platform team in Dubai. You
                    will own the product roadmap for core platform capabilities, driving initiatives
                    that impact millions of developers and businesses worldwide. This is a high-leverage
                    role with visibility to executive leadership and the opportunity to shape the future
                    of financial infrastructure.
                  </p>
                </div>
              )}

              {activeTab === 'responsibilities' && (
                <ul className="space-y-3 text-sm text-neutral-700">
                  {[
                    'Define and drive the product vision and roadmap for Stripe\'s Platform infrastructure.',
                    'Collaborate cross-functionally with engineering, design, data science, and GTM teams.',
                    'Analyze user research, usage data, and market trends to prioritize impactful initiatives.',
                    'Define success metrics, OKRs, and KPIs for platform features and track progress.',
                    'Champion developer experience improvements and advocate for external developers.',
                    'Communicate product strategy and progress clearly to leadership and stakeholders.',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === 'requirements' && (
                <div className="space-y-5 text-sm text-neutral-700">
                  <div>
                    <p className="font-semibold text-neutral-900 mb-2">Must-Have Skills</p>
                    <ul className="space-y-2">
                      {[
                        '5+ years of product management experience at a technology company',
                        'Experience building developer-facing or API-first products',
                        'Strong analytical skills and data-driven decision making',
                        'Excellent written and verbal communication skills',
                        "Bachelor's degree in Computer Science, Engineering, or related field",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900 mb-2">Preferred Qualifications</p>
                    <ul className="space-y-2">
                      {[
                        'Experience with cloud infrastructure (AWS, GCP, or Azure)',
                        '5+ years of team leadership or management experience',
                        'Background in fintech or payments industry',
                        'MBA or advanced technical degree',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <div className="w-4 h-4 rounded-full border-2 border-neutral-300 mt-0.5 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'benefits' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      icon: <Shield className="w-5 h-5 text-success-500" />,
                      title: 'Comprehensive Health Insurance',
                      desc: 'Medical, dental and vision for you and family',
                    },
                    {
                      icon: <Award className="w-5 h-5 text-primary-500" />,
                      title: 'Equity & Stock Options',
                      desc: 'Meaningful equity stake in Stripe\'s growth',
                    },
                    {
                      icon: <Globe className="w-5 h-5 text-ai-500" />,
                      title: 'Flexible Remote Work',
                      desc: 'Hybrid model — 2 days in Dubai office',
                    },
                    {
                      icon: <GraduationCap className="w-5 h-5 text-warning-500" />,
                      title: 'Learning & Development',
                      desc: '$2,000 annual learning stipend',
                    },
                    {
                      icon: <Heart className="w-5 h-5 text-error-500" />,
                      title: 'Wellness Benefits',
                      desc: 'Mental health support and gym membership',
                    },
                    {
                      icon: <Zap className="w-5 h-5 text-secondary-500" />,
                      title: 'Home Office Setup',
                      desc: 'Full home office equipment allowance',
                    },
                  ].map((benefit) => (
                    <div
                      key={benefit.title}
                      className="flex items-start gap-3 p-4 bg-neutral-50 rounded-xl border border-neutral-100"
                    >
                      <span className="mt-0.5 shrink-0">{benefit.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-neutral-900">{benefit.title}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">{benefit.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 6. Company Section */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-bold text-base shrink-0 shadow-md">
                  ST
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-900">Stripe</h2>
                  <p className="text-sm text-neutral-500">Fintech · 10,000+ employees · San Francisco, CA</p>
                </div>
              </div>

              {/* Stat tiles */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { icon: <Star className="w-4 h-4 text-warning-500" />, label: 'Glassdoor', value: '4.5★' },
                  { icon: <Calendar className="w-4 h-4 text-neutral-400" />, label: 'Founded', value: '2010' },
                  { icon: <TrendingUp className="w-4 h-4 text-success-500" />, label: 'Hiring Trend', value: 'Growing' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col items-center gap-1 p-3 bg-neutral-50 rounded-xl border border-neutral-100 text-center"
                  >
                    {stat.icon}
                    <span className="text-sm font-bold text-neutral-900">{stat.value}</span>
                    <span className="text-xs text-neutral-500">{stat.label}</span>
                  </div>
                ))}
              </div>

              <p className="text-sm text-neutral-600 leading-relaxed">
                Stripe builds economic infrastructure for the internet. Businesses of every size —
                from new startups to public companies like Salesforce and Facebook — use Stripe's
                software and APIs to accept payments and manage their businesses online.
              </p>
            </div>

          </div>

          {/* ──────────── RIGHT SIDEBAR ──────────── */}
          <div className="w-full lg:w-72 shrink-0 space-y-4 lg:sticky lg:top-8">

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-neutral-900 mb-4">Quick Actions</h3>
              <button onClick={() => navigate('/candidate/apply')} className="w-full py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold rounded-xl shadow-sm hover:from-primary-700 hover:to-primary-800 transition-all text-sm mb-2">
                Apply Now
              </button>
              <button
                onClick={() => setSaved(!saved)}
                className="w-full py-2.5 border border-neutral-200 text-neutral-700 font-medium rounded-xl hover:bg-neutral-50 transition-all text-sm flex items-center justify-center gap-2"
              >
                {saved ? (
                  <BookmarkCheck className="w-4 h-4 text-primary-600" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
                {saved ? 'Saved' : 'Save Job'}
              </button>
              <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center gap-1.5 text-xs text-neutral-500">
                <Clock className="w-3.5 h-3.5" />
                Application Deadline: Open until filled
              </div>
            </div>

            {/* Match Score Summary */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-neutral-900 mb-4">Match Score</h3>
              <div className="flex justify-center mb-3">
                <CircularProgress percent={94} size={100} strokeWidth={7} textSize="text-2xl" label="Match" />
              </div>
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 bg-success-50 text-success-600 text-xs font-semibold px-3 py-1 rounded-full border border-success-100">
                  <TrendingUp className="w-3 h-3" />
                  High Career Growth
                </span>
                <button className="flex items-center gap-1 text-xs text-primary-600 font-medium hover:underline mx-auto">
                  4 ways to improve <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Similar Opportunities */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-neutral-900 mb-4">Similar Opportunities</h3>
              <div className="space-y-3">
                {[
                  { initials: 'LN', company: 'Linear', title: 'Staff Engineer', match: 91, color: 'from-violet-500 to-purple-600' },
                  { initials: 'FG', company: 'Figma', title: 'Principal PM', match: 88, color: 'from-pink-500 to-rose-600' },
                  { initials: 'VC', company: 'Vercel', title: 'Senior PM', match: 86, color: 'from-slate-600 to-slate-800' },
                ].map((job) => (
                  <button
                    key={job.company}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-neutral-50 transition-all border border-transparent hover:border-neutral-100 text-left"
                  >
                    <div
                      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${job.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}
                    >
                      {job.initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-neutral-900 truncate">{job.title}</p>
                      <p className="text-xs text-neutral-500">{job.company}</p>
                    </div>
                    <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full shrink-0">
                      {job.match}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* AI Next Step */}
            <div className="bg-ai-50 border border-ai-200 rounded-xl p-4">
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-4 h-4 text-ai-600" />
                <span className="text-xs font-bold text-ai-700">AI Suggests</span>
              </div>
              <p className="text-xs text-neutral-700 leading-relaxed mb-3">
                Apply now before this role gets competitive. Posted 3 days ago with strong recruiter
                activity.
              </p>
              <button onClick={() => navigate('/candidate/apply')} className="w-full py-2 bg-gradient-to-r from-primary-600 to-primary-700 text-white text-xs font-semibold rounded-lg hover:from-primary-700 hover:to-primary-800 transition-all">
                Apply Now
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
