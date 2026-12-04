import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  Sparkles,
  ArrowRight,
  Upload,
  Brain,
  Target,
  Rocket,
  TrendingUp,
  Star,
  CheckCircle,
  Zap,
  MessageSquare,
  ClipboardList,
  Users,
  ChevronRight,
} from 'lucide-react';

// ─── Fixed Header ────────────────────────────────────────────────────────────

function Header() {
  const navigate = useNavigate();
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/90 backdrop-blur-md border-b border-neutral-200/80">
      <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-neutral-900">CareerAI</span>
        </div>

        {/* Center nav */}
        <nav className="hidden md:flex items-center gap-6">
          {['How It Works', 'Opportunities', 'Career Intelligence', 'Assessments'].map((label) => (
            <a
              key={label}
              href="#"
              className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="hidden md:inline-flex text-xs text-neutral-400 hover:text-neutral-600 border border-neutral-200 rounded-lg px-3 py-1.5 transition-colors"
          >
            Admin / Recruiter →
          </button>
          <Link
            to="/candidate/signin"
            className="text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/candidate/signup"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition-colors shadow-sm"
          >
            Get Started <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

const journeySteps = [
  { icon: Upload, label: 'Upload CV', color: 'from-primary-500 to-primary-600' },
  { icon: Brain, label: 'AI Understands', color: 'from-secondary-500 to-secondary-600' },
  { icon: Star, label: 'Discover Strengths', color: 'from-ai-500 to-ai-600' },
  { icon: Target, label: 'Find Opportunities', color: 'from-primary-600 to-secondary-500' },
  { icon: TrendingUp, label: 'Improve', color: 'from-success-500 to-success-600' },
  { icon: Rocket, label: 'Grow', color: 'from-secondary-600 to-primary-600' },
];

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-primary-50/50 to-secondary-50/30 overflow-hidden pt-16">
      {/* Decorative blobs */}
      <div className="absolute top-24 -left-32 w-96 h-96 bg-primary-200/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-16 -right-32 w-96 h-96 bg-secondary-200/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-ai-100/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-5xl mx-auto px-6 text-center">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-100 text-primary-700 text-xs font-medium mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI-Powered Career Intelligence
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-5xl md:text-6xl lg:text-7xl font-bold text-neutral-900 leading-tight mb-6"
        >
          Your career deserves{' '}
          <span className="bg-gradient-to-r from-primary-600 via-secondary-600 to-ai-500 bg-clip-text text-transparent">
            its own intelligence.
          </span>
        </motion.h1>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg text-neutral-600 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Understand your strengths, discover opportunities that fit you, identify what is holding
          you back, and let AI help you move your career forward.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-20"
        >
          <Link
            to="/candidate/signup"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-700 hover:to-secondary-700 text-white font-semibold text-sm shadow-lg shadow-primary-500/25 transition-all hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5"
          >
            Build My Career Profile <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/candidate/opportunities"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 font-semibold text-sm transition-colors"
          >
            Explore Opportunities
          </Link>
        </motion.div>

        {/* Journey flow */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="flex flex-wrap items-center justify-center gap-3"
        >
          {journeySteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.label} className="flex items-center gap-3">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-md`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs text-neutral-600 font-medium whitespace-nowrap">
                    {step.label}
                  </span>
                </div>
                {i < journeySteps.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-neutral-300 mb-4 shrink-0" />
                )}
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Features Grid ─────────────────────────────────────────────────────────────

const features = [
  {
    icon: Brain,
    title: 'Career Intelligence',
    desc: 'Deep AI analysis of your career trajectory, strengths, and growth opportunities.',
    gradient: 'from-primary-500 to-primary-600',
    bg: 'bg-primary-50',
  },
  {
    icon: Target,
    title: 'Smart Job Matching',
    desc: 'Find roles that genuinely fit your skills, values, and career goals.',
    gradient: 'from-secondary-500 to-secondary-600',
    bg: 'bg-secondary-50',
  },
  {
    icon: TrendingUp,
    title: 'Skill Gap Analysis',
    desc: 'Pinpoint exactly what to learn next to reach your target role faster.',
    gradient: 'from-ai-500 to-ai-600',
    bg: 'bg-ai-50',
  },
  {
    icon: Star,
    title: 'Career Strength',
    desc: 'Your personalised Career Strength score — measure and track your market value.',
    gradient: 'from-warning-500 to-warning-600',
    bg: 'bg-warning-50',
    badge: 'Beta',
  },
  {
    icon: MessageSquare,
    title: 'AI Career Assistant',
    desc: 'Ask questions, get coaching, and plan your next move with an AI advisor.',
    gradient: 'from-success-500 to-success-600',
    bg: 'bg-success-50',
  },
  {
    icon: ClipboardList,
    title: 'Assessments',
    desc: 'Validate your skills with role-specific assessments that employers trust.',
    gradient: 'from-primary-600 to-secondary-500',
    bg: 'bg-primary-50',
  },
  {
    icon: Users,
    title: 'Interview Preparation',
    desc: 'Practise with AI-generated interview questions tailored to your target roles.',
    gradient: 'from-secondary-600 to-ai-500',
    bg: 'bg-secondary-50',
  },
];

function FeaturesGrid() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-primary-600 mb-3">Everything you need</p>
          <h2 className="text-4xl font-bold text-neutral-900 mb-4">
            Built for serious career growth
          </h2>
          <p className="text-neutral-500 max-w-xl mx-auto">
            Every tool on the platform is designed to give you an unfair advantage in your career.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="relative group p-6 rounded-2xl border border-neutral-200 hover:border-primary-200 bg-white hover:shadow-lg transition-all duration-200"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4 shadow-sm`}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold text-neutral-900">{f.title}</h3>
                  {f.badge && (
                    <span className="px-1.5 py-0.5 rounded-md bg-warning-100 text-warning-700 text-xs font-medium">
                      {f.badge}
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Acquisition Cards ──────────────────────────────────────────────────────────

const acquisitionCards = [
  {
    icon: Star,
    title: 'Check My Career Strength',
    desc: 'Get your Career Strength score in minutes — see how you compare.',
    gradient: 'from-warning-500 to-warning-600',
    cta: 'Check Now',
    comingSoon: false,
    to: '/candidate/signup',
  },
  {
    icon: Upload,
    title: 'Analyse My CV',
    desc: 'Upload your CV and get instant AI feedback with actionable improvements.',
    gradient: 'from-primary-500 to-primary-600',
    cta: 'Analyse CV',
    comingSoon: false,
    to: '/candidate/signup',
  },
  {
    icon: Target,
    title: 'Find Jobs That Match Me',
    desc: 'Discover roles matched to your unique profile — not just keyword searches.',
    gradient: 'from-secondary-500 to-secondary-600',
    cta: 'Find My Match',
    comingSoon: false,
    to: '/candidate/opportunities',
  },
  {
    icon: TrendingUp,
    title: 'Discover My Skill Gaps',
    desc: 'See exactly what skills you need to land your next target role.',
    gradient: 'from-ai-500 to-ai-600',
    cta: 'Coming Soon',
    comingSoon: true,
    to: '#',
  },
];

function AcquisitionCards() {
  return (
    <section className="py-24 bg-neutral-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-14">
          <h2 className="text-4xl font-bold text-neutral-900 mb-4">Try it now — for free</h2>
          <p className="text-neutral-500">No account required to get started.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {acquisitionCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
              >
                <Link
                  to={card.to}
                  className={`block h-full p-6 rounded-2xl border-2 border-neutral-200 bg-white hover:border-primary-300 hover:shadow-xl transition-all duration-200 group ${card.comingSoon ? 'cursor-default' : ''}`}
                  onClick={(e) => card.comingSoon && e.preventDefault()}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200`}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    {card.comingSoon && (
                      <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-500 text-xs font-medium">
                        Coming Soon
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2 leading-snug">{card.title}</h3>
                  <p className="text-sm text-neutral-500 mb-5 leading-relaxed">{card.desc}</p>
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-medium ${card.comingSoon ? 'text-neutral-400' : 'text-primary-600 group-hover:gap-2.5 transition-all'}`}
                  >
                    {card.cta}
                    {!card.comingSoon && <ArrowRight className="w-3.5 h-3.5" />}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── How It Works ──────────────────────────────────────────────────────────────

const howSteps = [
  {
    num: '01',
    icon: Upload,
    title: 'Upload Your CV',
    desc: 'Paste your CV or upload a file. Our AI reads it in seconds and extracts your full career history.',
    gradient: 'from-primary-500 to-primary-600',
  },
  {
    num: '02',
    icon: Brain,
    title: 'AI Builds Your Profile',
    desc: 'We surface your strengths, identify patterns, and benchmark you against real market data.',
    gradient: 'from-secondary-500 to-secondary-600',
  },
  {
    num: '03',
    icon: Rocket,
    title: 'Discover & Grow',
    desc: 'Explore matched opportunities, close skill gaps, and track your Career Strength improving over time.',
    gradient: 'from-ai-500 to-ai-600',
  },
];

function HowItWorks() {
  return (
    <section className="py-24 bg-white" id="how-it-works">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-primary-600 mb-3">Simple, powerful</p>
          <h2 className="text-4xl font-bold text-neutral-900 mb-4">How it works</h2>
          <p className="text-neutral-500 max-w-md mx-auto">
            From CV to career clarity in three steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connector line */}
          <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-px bg-gradient-to-r from-primary-200 via-secondary-200 to-ai-200" />

          {howSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                className="relative flex flex-col items-center text-center"
              >
                <div className="relative mb-6">
                  <div
                    className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center shadow-xl`}
                  >
                    <Icon className="w-9 h-9 text-white" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-neutral-900 text-white text-xs font-bold flex items-center justify-center">
                    {step.num}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 mb-3">{step.title}</h3>
                <p className="text-neutral-500 text-sm leading-relaxed max-w-xs">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─── Final CTA ─────────────────────────────────────────────────────────────────

function FinalCTA() {
  return (
    <section className="py-24 bg-gradient-to-br from-neutral-900 to-primary-950 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-3xl mx-auto px-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-white/80 text-xs font-medium mb-6">
          <CheckCircle className="w-3.5 h-3.5 text-success-400" />
          Free to get started — no credit card required
        </div>
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
          Your career clarity starts{' '}
          <span className="bg-gradient-to-r from-primary-300 to-secondary-300 bg-clip-text text-transparent">
            today.
          </span>
        </h2>
        <p className="text-neutral-400 text-lg mb-10 leading-relaxed">
          Join thousands of professionals who use CareerAI to understand their strengths, close
          skill gaps, and land the roles they deserve.
        </p>
        <Link
          to="/candidate/signup"
          className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-400 hover:to-secondary-400 text-white font-semibold shadow-2xl shadow-primary-500/30 transition-all hover:-translate-y-0.5 hover:shadow-primary-500/40"
        >
          Build My Career Profile <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────────

export function CandidateLanding() {
  return (
    <div className="font-sans">
      <Header />
      <Hero />
      <FeaturesGrid />
      <AcquisitionCards />
      <HowItWorks />
      <FinalCTA />
    </div>
  );
}
