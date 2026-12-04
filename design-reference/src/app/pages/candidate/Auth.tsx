import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Eye,
  EyeOff,
  Mail,
  CheckCircle,
  RefreshCw,
  ArrowLeft,
  TrendingUp,
  Zap,
  BarChart3,
} from 'lucide-react';

// ─── Types ─────────────────────────────────────────────────────────────────────

type Mode = 'signup' | 'signin' | 'verify';

type VerifyStatus =
  | 'Email Sent'
  | 'Resending'
  | 'Email Resent'
  | 'Verification Expired'
  | 'Invalid Link'
  | 'Already Verified';

// ─── Right Decorative Panel ────────────────────────────────────────────────────

const floatingStats = [
  {
    icon: TrendingUp,
    label: '92% match',
    sub: 'to Senior Engineer at Stripe',
    color: 'text-success-400',
    bg: 'bg-success-500/15',
    delay: 0,
  },
  {
    icon: BarChart3,
    label: '+4 Career Strength',
    sub: 'this month',
    color: 'text-primary-300',
    bg: 'bg-primary-500/15',
    delay: 0.15,
  },
  {
    icon: Zap,
    label: 'Profile strength 64% → 89%',
    sub: 'jumped this week',
    color: 'text-warning-400',
    bg: 'bg-warning-500/15',
    delay: 0.3,
  },
];

function DecorativePanel() {
  return (
    <div className="hidden lg:flex flex-col justify-between h-full bg-gradient-to-br from-primary-900 via-secondary-900 to-neutral-900 p-10 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-primary-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-60 h-60 bg-secondary-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Logo */}
      <div className="relative flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <span className="text-white font-semibold text-lg">CareerAI</span>
      </div>

      {/* Center content */}
      <div className="relative space-y-6">
        <h2 className="text-3xl font-bold text-white leading-tight">
          Intelligence that moves{' '}
          <span className="bg-gradient-to-r from-primary-300 to-secondary-300 bg-clip-text text-transparent">
            your career forward.
          </span>
        </h2>

        <div className="space-y-4">
          {floatingStats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.6 + stat.delay }}
                className="flex items-start gap-3 p-4 rounded-xl bg-white/8 backdrop-blur-sm border border-white/10"
              >
                <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-4.5 h-4.5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{stat.label}</p>
                  <p className="text-neutral-400 text-xs mt-0.5">{stat.sub}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Social proof */}
      <div className="relative">
        <div className="flex -space-x-2 mb-3">
          {['#6366f1', '#a855f7', '#06b6d4', '#22c55e', '#f59e0b'].map((color, i) => (
            <div
              key={i}
              className="w-8 h-8 rounded-full border-2 border-neutral-900 flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: color }}
            >
              {String.fromCharCode(65 + i)}
            </div>
          ))}
        </div>
        <p className="text-neutral-400 text-sm">
          <span className="text-white font-semibold">Trusted by 12,000+ professionals</span>
          {' '}already growing with CareerAI.
        </p>
      </div>
    </div>
  );
}

// ─── Shared Input ──────────────────────────────────────────────────────────────

function InputField({
  label,
  type,
  value,
  onChange,
  placeholder,
  rightElement,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rightElement?: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900 placeholder-neutral-400 bg-white transition-all"
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
    </div>
  );
}

// ─── Social Buttons ────────────────────────────────────────────────────────────

function SocialButtons() {
  return (
    <div className="space-y-2.5">
      {[
        { label: 'Continue with Google', bg: 'bg-neutral-100', logo: 'G' },
        { label: 'Continue with LinkedIn', bg: 'bg-blue-50', logo: 'in' },
      ].map((s) => (
        <button
          key={s.label}
          disabled
          className="relative w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-400 cursor-not-allowed"
        >
          <span className={`w-5 h-5 rounded ${s.bg} text-xs font-bold flex items-center justify-center text-neutral-400`}>
            {s.logo}
          </span>
          {s.label}
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-300">
            Coming Soon
          </span>
        </button>
      ))}
    </div>
  );
}

// ─── Divider ──────────────────────────────────────────────────────────────────

function Divider() {
  return (
    <div className="relative flex items-center gap-3">
      <div className="flex-1 h-px bg-neutral-200" />
      <span className="text-xs text-neutral-400">or</span>
      <div className="flex-1 h-px bg-neutral-200" />
    </div>
  );
}

// ─── Logo ─────────────────────────────────────────────────────────────────────

function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-2">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
        <Sparkles className="w-3.5 h-3.5 text-white" />
      </div>
      <span className="font-semibold text-neutral-900">CareerAI</span>
    </Link>
  );
}

// ─── Sign Up Form ──────────────────────────────────────────────────────────────

function SignUpForm({ onVerify }: { onVerify: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Logo />
        <h1 className="text-2xl font-bold text-neutral-900 mt-5 mb-1.5">
          Create your Career Profile
        </h1>
        <p className="text-sm text-neutral-500">Start understanding your career in minutes.</p>
      </div>

      <div className="space-y-4">
        <InputField
          label="Email address"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />
        <InputField
          label="Password"
          type={showPass ? 'text' : 'password'}
          value={password}
          onChange={setPassword}
          placeholder="Create a strong password"
          rightElement={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="text-neutral-400 hover:text-neutral-600 transition-colors"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />
        <InputField
          label="Confirm password"
          type={showConfirm ? 'text' : 'password'}
          value={confirm}
          onChange={setConfirm}
          placeholder="Repeat your password"
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="text-neutral-400 hover:text-neutral-600 transition-colors"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        {/* Terms */}
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-primary-600"
          />
          <span className="text-xs text-neutral-500 leading-relaxed">
            I agree to the{' '}
            <a href="#" className="text-primary-600 hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#" className="text-primary-600 hover:underline">
              Privacy Policy
            </a>
          </span>
        </label>
      </div>

      <button
        onClick={onVerify}
        className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-700 hover:to-secondary-700 text-white font-semibold text-sm shadow-md shadow-primary-500/20 transition-all hover:-translate-y-0.5 hover:shadow-lg"
      >
        Create My Career Profile
      </button>

      <Divider />
      <SocialButtons />

      <p className="text-center text-xs text-neutral-500">
        Already have an account?{' '}
        <Link to="/candidate/signin" className="text-primary-600 font-medium hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}

// ─── Sign In Form ──────────────────────────────────────────────────────────────

function SignInForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Logo />
        <h1 className="text-2xl font-bold text-neutral-900 mt-5 mb-1.5">Welcome back</h1>
        <p className="text-sm text-neutral-500">Sign in to continue your career journey.</p>
      </div>

      <div className="space-y-4">
        <InputField
          label="Email address"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />
        <InputField
          label="Password"
          type={showPass ? 'text' : 'password'}
          value={password}
          onChange={setPassword}
          placeholder="Your password"
          rightElement={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="text-neutral-400 hover:text-neutral-600 transition-colors"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="accent-primary-600"
            />
            <span className="text-xs text-neutral-600">Remember me</span>
          </label>
          <a href="#" className="text-xs text-primary-600 hover:underline">
            Forgot password?
          </a>
        </div>
      </div>

      <button
        onClick={() => navigate('/candidate/home')}
        className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-700 hover:to-secondary-700 text-white font-semibold text-sm shadow-md shadow-primary-500/20 transition-all hover:-translate-y-0.5"
      >
        Sign In
      </button>

      <Divider />
      <SocialButtons />

      <p className="text-center text-xs text-neutral-500">
        New here?{' '}
        <Link to="/candidate/signup" className="text-primary-600 font-medium hover:underline">
          Create your Career Profile
        </Link>
      </p>
    </div>
  );
}

// ─── Verify Form ──────────────────────────────────────────────────────────────

const verifyStatuses: VerifyStatus[] = [
  'Email Sent',
  'Resending',
  'Email Resent',
  'Verification Expired',
  'Invalid Link',
  'Already Verified',
];

const statusConfig: Record<VerifyStatus, { bg: string; text: string; dot: string }> = {
  'Email Sent': { bg: 'bg-primary-50', text: 'text-primary-700', dot: 'bg-primary-500' },
  'Resending': { bg: 'bg-neutral-100', text: 'text-neutral-600', dot: 'bg-neutral-400' },
  'Email Resent': { bg: 'bg-success-50', text: 'text-success-700', dot: 'bg-success-500' },
  'Verification Expired': { bg: 'bg-error-50', text: 'text-error-700', dot: 'bg-error-500' },
  'Invalid Link': { bg: 'bg-error-50', text: 'text-error-700', dot: 'bg-error-500' },
  'Already Verified': { bg: 'bg-warning-50', text: 'text-warning-700', dot: 'bg-warning-500' },
};

const DEMO_EMAIL = 'sarah@example.com';

function VerifyForm() {
  const navigate = useNavigate();
  const [resent, setResent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [activeStatus, setActiveStatus] = useState<VerifyStatus>('Email Sent');

  // Auto-verify after 3 seconds (demo)
  useEffect(() => {
    const timer = setTimeout(() => setVerified(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  function handleResend() {
    setActiveStatus('Resending');
    setResent(false);
    setTimeout(() => {
      setActiveStatus('Email Resent');
      setResent(true);
      setTimeout(() => setResent(false), 3000);
    }, 1200);
  }

  if (verified) {
    return (
      <motion.div
        key="verified"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center text-center gap-6"
      >
        <div className="w-20 h-20 rounded-full bg-success-100 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-success-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">Email verified!</h2>
          <p className="text-neutral-500 text-sm">
            Your account is ready. Let's build your career profile.
          </p>
        </div>
        <button
          onClick={() => navigate('/candidate/onboarding')}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-secondary-600 text-white font-semibold text-sm shadow-md shadow-primary-500/20 transition-all hover:-translate-y-0.5"
        >
          Start My Career Profile
        </button>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col items-center text-center gap-6">
      <Logo />

      {/* Pulsing mail icon */}
      <div className="relative">
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center"
        >
          <Mail className="w-9 h-9 text-primary-600" />
        </motion.div>
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full bg-primary-200"
        />
      </div>

      <div>
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">Check your inbox</h2>
        <p className="text-sm text-neutral-500 leading-relaxed">
          We've sent a verification link to
        </p>
        <p className="text-sm font-semibold text-neutral-800 mt-1">{DEMO_EMAIL}</p>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap justify-center gap-2 w-full">
        {verifyStatuses.map((status) => {
          const cfg = statusConfig[status];
          const isActive = activeStatus === status;
          return (
            <button
              key={status}
              onClick={() => setActiveStatus(status)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
                isActive
                  ? `${cfg.bg} ${cfg.text} border-current border-opacity-30 shadow-sm`
                  : 'bg-neutral-50 text-neutral-400 border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? cfg.dot : 'bg-neutral-300'}`} />
              {status}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 w-full">
        <button
          onClick={handleResend}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-neutral-300 hover:border-neutral-400 text-sm text-neutral-700 font-medium transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${activeStatus === 'Resending' ? 'animate-spin' : ''}`} />
          {resent ? 'Email Resent ✓' : activeStatus === 'Resending' ? 'Resending…' : 'Resend Email'}
        </button>

        <Link
          to="/candidate/signup"
          className="inline-flex items-center justify-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-700 transition-colors"
        >
          <ArrowLeft className="w-3 h-3" /> Change email address
        </Link>
      </div>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function CandidateAuth({ mode = 'signup' }: { mode?: Mode }) {
  const [currentMode, setCurrentMode] = useState<Mode>(mode);

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Form panel */}
      <div className="flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-sm">
          <AnimatePresence mode="wait">
            {currentMode === 'signup' && (
              <motion.div
                key="signup"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.22 }}
              >
                <SignUpForm onVerify={() => setCurrentMode('verify')} />
              </motion.div>
            )}
            {currentMode === 'signin' && (
              <motion.div
                key="signin"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.22 }}
              >
                <SignInForm />
              </motion.div>
            )}
            {currentMode === 'verify' && (
              <motion.div
                key="verify"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.22 }}
              >
                <VerifyForm />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Decorative panel */}
      <DecorativePanel />
    </div>
  );
}
