import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router';
import {
  Upload, Edit, CheckCircle, XCircle, AlertCircle, Loader2,
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  Plus, X, Camera, Briefcase, GraduationCap, Star,
  Award, Target, Rocket, User, MapPin,
  Globe, TrendingUp, ArrowRight, Shield, FileText, Brain,
  Clock, Link, Check, Trash2, RefreshCw, Sparkles, Zap, Save,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

type Phase = 'entry' | 'upload' | 'processing' | 'form' | 'celebration';

interface Experience {
  id: string;
  company: string;
  title: string;
  type: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  achievements: string;
  skills: string[];
  expanded: boolean;
  aiExtracted: boolean;
}

interface Education {
  id: string;
  institution: string;
  level: string;
  degree: string;
  field: string;
  country: string;
  startYear: string;
  gradYear: string;
  gpa: string;
  expanded: boolean;
}

interface Language {
  id: string;
  language: string;
  proficiency: string;
}

interface Certification {
  id: string;
  name: string;
  organization: string;
  issueDate: string;
  expiry: string;
  url: string;
}

interface SuggestedSkill {
  name: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const PROCESSING_STAGES = [
  'Reading your resume',
  'Identifying your experience',
  'Understanding your education',
  'Detecting your skills',
  'Finding certifications',
  'Understanding your professional background',
  'Building your Career Profile',
];

const FORM_STEPS = [
  { label: 'Personal Info', icon: User },
  { label: 'Experience', icon: Briefcase },
  { label: 'Education', icon: GraduationCap },
  { label: 'Skills', icon: Star },
  { label: 'Languages & Certs', icon: Award },
  { label: 'Preferences', icon: Target },
  { label: 'Career Direction', icon: Rocket },
  { label: 'Review', icon: CheckCircle },
];

const UPLOAD_SIDEBAR_STEPS = [
  'Personal Information',
  'Professional Experience',
  'Education',
  'Skills',
  'Languages & Certifications',
  'Career Preferences',
  'Career Direction',
  'Profile Review',
];

const CONFETTI_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#f43f5e', '#0ea5e9'];
const CONFETTI_PIECES = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  left: `${(i * 7.3 + 3) % 100}%`,
  delay: `${((i * 0.17) % 2.5).toFixed(2)}s`,
  duration: `${(3 + (i * 0.13) % 3.5).toFixed(2)}s`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  width: `${7 + (i % 7)}px`,
  height: `${5 + (i % 5)}px`,
  rotate: `${(i * 37) % 360}deg`,
}));

const CAREER_DIRECTION_OPTIONS = [
  { icon: TrendingUp, title: 'Continue growing in my current profession', desc: 'Deepen expertise and advance within my field' },
  { icon: Rocket, title: 'Move into a more senior role', desc: 'Take on greater responsibility and leadership' },
  { icon: RefreshCw, title: 'Change career direction', desc: 'Pivot to a new industry or function' },
  { icon: Star, title: 'Explore leadership opportunities', desc: 'Transition into management or executive roles' },
  { icon: Brain, title: "I'm not sure — help me figure it out", desc: 'Explore options with AI-guided career counseling' },
];

const INITIAL_EXPERIENCES: Experience[] = [
  {
    id: 'exp-1',
    company: 'Stripe',
    title: 'Senior Software Engineer',
    type: 'Full-Time',
    location: 'San Francisco, CA',
    startDate: '2021-06',
    endDate: '',
    current: true,
    description: "Leading the development of Stripe's payment processing infrastructure, serving millions of businesses globally.",
    achievements: '• Reduced payment latency by 40% through distributed caching\n• Led a team of 6 engineers across 3 time zones\n• Launched improvements increasing partner revenue by $12M ARR',
    skills: ['TypeScript', 'Go', 'Kubernetes', 'PostgreSQL', 'Redis'],
    expanded: true,
    aiExtracted: true,
  },
  {
    id: 'exp-2',
    company: 'Linear',
    title: 'Software Engineer',
    type: 'Full-Time',
    location: 'Remote',
    startDate: '2018-03',
    endDate: '2021-05',
    current: false,
    description: "Built core product features for Linear's issue tracking platform, focusing on real-time collaboration.",
    achievements: '• Architected real-time sync engine for 10k concurrent users\n• Improved app performance by 60% through code-splitting\n• Implemented offline-first data layer reducing server load by 35%',
    skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'AWS'],
    expanded: false,
    aiExtracted: true,
  },
];

const INITIAL_EDUCATIONS: Education[] = [
  {
    id: 'edu-1',
    institution: 'Stanford University',
    level: "Master's Degree",
    degree: 'MSc Computer Science',
    field: 'Computer Science',
    country: 'United States',
    startYear: '2016',
    gradYear: '2018',
    gpa: '3.9',
    expanded: false,
  },
  {
    id: 'edu-2',
    institution: 'UC Berkeley',
    level: "Bachelor's Degree",
    degree: 'BSc Computer Science',
    field: 'Computer Science',
    country: 'United States',
    startYear: '2012',
    gradYear: '2016',
    gpa: '3.7',
    expanded: false,
  },
];

const INITIAL_CONFIRMED_SKILLS = [
  'Python', 'TypeScript', 'React', 'Node.js', 'AWS', 'PostgreSQL',
  'Docker', 'Kubernetes', 'GraphQL', 'REST APIs', 'System Design',
  'Redis', 'CI/CD', 'Leadership',
];

const INITIAL_SUGGESTED_SKILLS: SuggestedSkill[] = [
  { name: 'Terraform' },
  { name: 'Kafka' },
  { name: 'gRPC' },
  { name: 'Go' },
];

// ─── Sub-Components ───────────────────────────────────────────────────────────

function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cfg = {
    sm: { iconSize: 16, text: 'text-lg' },
    md: { iconSize: 20, text: 'text-xl' },
    lg: { iconSize: 28, text: 'text-3xl' },
  }[size];
  return (
    <div className="flex items-center gap-2">
      <div className="bg-primary-600 rounded-xl p-1.5 flex items-center justify-center">
        <Zap size={cfg.iconSize} className="text-white" />
      </div>
      <span className={`font-bold text-neutral-900 ${cfg.text}`}>
        Career<span className="text-primary-600">AI</span>
      </span>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1">
        <p className="text-sm font-medium text-neutral-700">{label}</p>
        {description && <p className="text-xs text-neutral-400 mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
          value ? 'bg-primary-600' : 'bg-neutral-200'
        }`}
      >
        <motion.span
          animate={{ x: value ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          className="inline-block h-5 w-5 rounded-full bg-white shadow"
        />
      </button>
    </div>
  );
}

function ExperienceCard({
  exp,
  onUpdate,
  onRemove,
  onAddSkill,
  onRemoveSkill,
}: {
  exp: Experience;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onUpdate: (field: keyof Experience, value: any) => void;
  onRemove: () => void;
  onAddSkill: (skill: string) => void;
  onRemoveSkill: (skill: string) => void;
}) {
  const [newSkill, setNewSkill] = useState('');

  const handleAddSkill = () => {
    if (newSkill.trim()) {
      onAddSkill(newSkill.trim());
      setNewSkill('');
    }
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
      <div className="p-4 flex items-center gap-3">
        <div className="bg-primary-50 rounded-lg p-2 flex-shrink-0">
          <Briefcase size={17} className="text-primary-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-neutral-900 text-sm truncate">
              {exp.title || 'New Position'}
            </p>
            {exp.aiExtracted && (
              <span className="bg-ai-50 text-ai-700 text-xs font-bold px-1.5 py-0.5 rounded-full border border-ai-200 flex-shrink-0">
                AI Extracted
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-400 truncate">
            {exp.company || 'Company'} · {exp.startDate ? exp.startDate : '—'} – {exp.current ? 'Present' : (exp.endDate || '—')}
          </p>
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button onClick={onRemove} className="p-1.5 text-neutral-300 hover:text-error-500 transition-colors rounded-lg hover:bg-error-50">
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => onUpdate('expanded', !exp.expanded)}
            className="p-1.5 text-neutral-400 hover:text-neutral-600 transition-colors rounded-lg hover:bg-neutral-50"
          >
            {exp.expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {exp.expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-neutral-100"
          >
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Company *</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
                    value={exp.company}
                    onChange={e => onUpdate('company', e.target.value)}
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Job Title *</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
                    value={exp.title}
                    onChange={e => onUpdate('title', e.target.value)}
                    placeholder="e.g. Senior Engineer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Employment Type</label>
                  <select
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={exp.type}
                    onChange={e => onUpdate('type', e.target.value)}
                  >
                    {['Full-Time', 'Part-Time', 'Contract', 'Freelance', 'Internship'].map(t => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Location</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
                    value={exp.location}
                    onChange={e => onUpdate('location', e.target.value)}
                    placeholder="City, Country or Remote"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Start Date</label>
                  <input
                    type="month"
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={exp.startDate}
                    onChange={e => onUpdate('startDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">End Date</label>
                  <input
                    type="month"
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 disabled:bg-neutral-50 disabled:text-neutral-300"
                    value={exp.endDate}
                    onChange={e => onUpdate('endDate', e.target.value)}
                    disabled={exp.current}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exp.current}
                  onChange={e => onUpdate('current', e.target.checked)}
                  className="w-4 h-4 rounded accent-primary-600"
                />
                <span className="text-sm text-neutral-600 font-medium">Currently working here</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">Description</label>
                <textarea
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 resize-none"
                  rows={3}
                  value={exp.description}
                  onChange={e => onUpdate('description', e.target.value)}
                  placeholder="Describe your role and responsibilities..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">Key Achievements</label>
                <textarea
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 resize-none"
                  rows={4}
                  value={exp.achievements}
                  onChange={e => onUpdate('achievements', e.target.value)}
                  placeholder="• Start each achievement with a bullet point..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-2">Skills Used</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {exp.skills.map(skill => (
                    <span
                      key={skill}
                      className="flex items-center gap-1 bg-primary-50 text-primary-700 border border-primary-200 rounded-full px-2.5 py-1 text-xs font-semibold"
                    >
                      {skill}
                      <button onClick={() => onRemoveSkill(skill)} className="hover:text-error-600 transition-colors">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    className="flex-1 border border-neutral-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-primary-400"
                    placeholder="Add a skill..."
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddSkill()}
                  />
                  <button
                    onClick={handleAddSkill}
                    className="bg-neutral-100 hover:bg-neutral-200 text-neutral-600 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EducationCard({
  edu,
  onUpdate,
  onRemove,
}: {
  edu: Education;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onUpdate: (field: keyof Education, value: any) => void;
  onRemove: () => void;
}) {
  const levelOptions = [
    'High School',
    "Associate's Degree",
    "Bachelor's Degree",
    "Master's Degree",
    'Doctoral Degree (PhD)',
    'Professional Degree',
    'Certificate / Diploma',
    'Bootcamp',
    'Other',
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
      <div className="p-4 flex items-center gap-3">
        <div className="bg-secondary-50 rounded-lg p-2 flex-shrink-0">
          <GraduationCap size={17} className="text-secondary-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-neutral-900 text-sm truncate">
            {edu.degree || 'New Degree'}
          </p>
          <p className="text-xs text-neutral-400 truncate">
            {edu.institution || 'Institution'} · {edu.startYear || '—'} – {edu.gradYear || '—'}
          </p>
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button onClick={onRemove} className="p-1.5 text-neutral-300 hover:text-error-500 transition-colors rounded-lg hover:bg-error-50">
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => onUpdate('expanded', !edu.expanded)}
            className="p-1.5 text-neutral-400 hover:text-neutral-600 transition-colors rounded-lg hover:bg-neutral-50"
          >
            {edu.expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {edu.expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-neutral-100"
          >
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">Institution *</label>
                <input
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
                  value={edu.institution}
                  onChange={e => onUpdate('institution', e.target.value)}
                  placeholder="e.g. MIT, Oxford..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Level</label>
                  <select
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.level}
                    onChange={e => onUpdate('level', e.target.value)}
                  >
                    {levelOptions.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Field of Study</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.field}
                    onChange={e => onUpdate('field', e.target.value)}
                    placeholder="e.g. Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Degree / Qualification</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.degree}
                    onChange={e => onUpdate('degree', e.target.value)}
                    placeholder="e.g. BSc Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Country</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.country}
                    onChange={e => onUpdate('country', e.target.value)}
                    placeholder="Country"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Start Year</label>
                  <input
                    type="number"
                    min={1950}
                    max={2030}
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.startYear}
                    onChange={e => onUpdate('startYear', e.target.value)}
                    placeholder="2016"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Graduation Year</label>
                  <input
                    type="number"
                    min={1950}
                    max={2030}
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                    value={edu.gradYear}
                    onChange={e => onUpdate('gradYear', e.target.value)}
                    placeholder="2018"
                  />
                </div>
              </div>
              <div className="w-1/2 pr-1.5">
                <label className="block text-xs font-medium text-neutral-500 mb-1">
                  GPA <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <input
                  className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                  value={edu.gpa}
                  onChange={e => onUpdate('gpa', e.target.value)}
                  placeholder="e.g. 3.8"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CandidateOnboarding() {
  const navigate = useNavigate();

  // ─── Phase ──────────────────────────────────────────────────────────────
  const [phase, setPhase] = useState<Phase>('entry');

  // ─── Upload State ────────────────────────────────────────────────────────
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // ─── Processing State ────────────────────────────────────────────────────
  const [processingStage, setProcessingStage] = useState(0);
  const [completedStages, setCompletedStages] = useState<Set<number>>(new Set());
  const [processingDone, setProcessingDone] = useState(false);

  // ─── Form State ──────────────────────────────────────────────────────────
  const [formStep, setFormStep] = useState(1);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  // Step 1 — Personal Info
  const [personalInfo, setPersonalInfo] = useState({
    firstName: 'Sarah',
    middleName: '',
    lastName: 'Chen',
    headline: 'Senior Software Engineer | Building scalable payment systems',
    email: 'sarah.chen@example.com',
    phone: '415-555-0123',
    countryCode: '+1',
    country: 'United States',
    city: 'San Francisco',
    currentTitle: 'Senior Software Engineer',
    currentCompany: 'Stripe',
    yearsExperience: '8',
    nationality: 'American',
    dob: '1994-03-15',
  });

  // Step 2 — Experience
  const [experiences, setExperiences] = useState<Experience[]>(INITIAL_EXPERIENCES);
  const [aiHintDismissed, setAiHintDismissed] = useState(false);

  // Step 3 — Education
  const [educations, setEducations] = useState<Education[]>(INITIAL_EDUCATIONS);

  // Step 4 — Skills
  const [confirmedSkills, setConfirmedSkills] = useState<string[]>(INITIAL_CONFIRMED_SKILLS);
  const [suggestedSkills, setSuggestedSkills] = useState<SuggestedSkill[]>(INITIAL_SUGGESTED_SKILLS);
  const [newSkillInput, setNewSkillInput] = useState('');

  // Step 5 — Languages & Certs
  const [languages, setLanguages] = useState<Language[]>([
    { id: 'lang-1', language: 'English', proficiency: 'Native' },
    { id: 'lang-2', language: 'Spanish', proficiency: 'Conversational' },
  ]);
  const [certifications, setCertifications] = useState<Certification[]>([
    {
      id: 'cert-1',
      name: 'AWS Solutions Architect – Associate',
      organization: 'Amazon Web Services',
      issueDate: '2023-04',
      expiry: '2026-04',
      url: 'https://aws.amazon.com/certification/',
    },
  ]);

  // Step 6 — Career Preferences
  const [jobSearchStatus, setJobSearchStatus] = useState('Open to Opportunities');
  const [desiredRoles, setDesiredRoles] = useState(['Senior Software Engineer', 'Principal Engineer']);
  const [workPreferences, setWorkPreferences] = useState(['Remote', 'Hybrid']);
  const [employmentTypes, setEmploymentTypes] = useState(['Full-Time']);
  const [salaryMin, setSalaryMin] = useState('180000');
  const [salaryPreferred, setSalaryPreferred] = useState('220000');
  const [salaryCurrency, setSalaryCurrency] = useState('USD');
  const [salaryPeriod, setSalaryPeriod] = useState('Annual');
  const [noticePeriod, setNoticePeriod] = useState('2 weeks');
  const [availableFrom, setAvailableFrom] = useState('');
  const [willingToRelocate, setWillingToRelocate] = useState(false);
  const [openToInternational, setOpenToInternational] = useState(true);
  const [newRoleInput, setNewRoleInput] = useState('');

  // Step 7 — Career Direction
  const [careerDirectionIndex, setCareerDirectionIndex] = useState(1);
  const [desiredFutureRole, setDesiredFutureRole] = useState('');

  // ─── Effects ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (phase !== 'processing') return;
    setProcessingStage(0);
    setCompletedStages(new Set());
    setProcessingDone(false);

    const timers: ReturnType<typeof setTimeout>[] = [];
    PROCESSING_STAGES.forEach((_, i) => {
      timers.push(
        setTimeout(() => {
          setCompletedStages(prev => new Set([...prev, i]));
          if (i < PROCESSING_STAGES.length - 1) {
            setProcessingStage(i + 1);
          } else {
            setProcessingDone(true);
          }
        }, (i + 1) * 900)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, [phase]);

  // ─── Handlers ────────────────────────────────────────────────────────────

  const simulateFileUpload = useCallback(() => {
    setFileName('Sarah_Chen_Resume.pdf');
    setFileSize('284 KB');
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(p => {
        const next = p + 10 + Math.random() * 12;
        if (next >= 100) {
          clearInterval(interval);
          return 100;
        }
        return next;
      });
    }, 130);
  }, []);

  const removeFile = () => {
    setFileName(null);
    setFileSize(null);
    setUploadProgress(0);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateExperience = (id: string, field: keyof Experience, value: any) => {
    setExperiences(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const addExperience = () => {
    setExperiences(prev => [...prev, {
      id: `exp-${Date.now()}`,
      company: '',
      title: '',
      type: 'Full-Time',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
      achievements: '',
      skills: [],
      expanded: true,
      aiExtracted: false,
    }]);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateEducation = (id: string, field: keyof Education, value: any) => {
    setEducations(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const addEducation = () => {
    setEducations(prev => [...prev, {
      id: `edu-${Date.now()}`,
      institution: '',
      level: "Bachelor's Degree",
      degree: '',
      field: '',
      country: '',
      startYear: '',
      gradYear: '',
      gpa: '',
      expanded: true,
    }]);
  };

  const addNewSkill = () => {
    const skill = newSkillInput.trim();
    if (skill && !confirmedSkills.includes(skill)) {
      setConfirmedSkills(prev => [...prev, skill]);
      setNewSkillInput('');
    }
  };

  const addLanguage = () => {
    setLanguages(prev => [...prev, { id: `lang-${Date.now()}`, language: '', proficiency: 'Conversational' }]);
  };

  const updateLanguage = (id: string, field: keyof Language, value: string) => {
    setLanguages(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const addCertification = () => {
    setCertifications(prev => [...prev, {
      id: `cert-${Date.now()}`,
      name: '',
      organization: '',
      issueDate: '',
      expiry: '',
      url: '',
    }]);
  };

  const updateCertification = (id: string, field: keyof Certification, value: string) => {
    setCertifications(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const addDesiredRole = () => {
    const role = newRoleInput.trim();
    if (role && !desiredRoles.includes(role)) {
      setDesiredRoles(prev => [...prev, role]);
      setNewRoleInput('');
    }
  };

  const toggleWorkPreference = (pref: string) => {
    setWorkPreferences(prev =>
      prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref]
    );
  };

  const toggleEmploymentType = (type: string) => {
    setEmploymentTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  // ─── Phase 1: Entry ───────────────────────────────────────────────────────

  const renderEntry = () => (
    <motion.div
      key="entry"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-white flex flex-col items-center justify-center p-6"
    >
      <div className="w-full max-w-lg">
        <div className="flex justify-center mb-10">
          <Logo size="lg" />
        </div>

        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-neutral-900 mb-3">
            Let's understand your career.
          </h1>
          <p className="text-neutral-500 text-base leading-relaxed">
            Build a comprehensive profile to unlock personalized opportunities and AI-powered guidance.
          </p>
        </div>

        <div className="space-y-4">
          {/* Upload CV */}
          <motion.button
            whileHover={{ scale: 1.01, y: -1 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setPhase('upload')}
            className="w-full bg-white border-2 border-primary-200 hover:border-primary-500 hover:shadow-md rounded-2xl p-6 text-left transition-all group cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="bg-primary-50 rounded-xl p-3 group-hover:bg-primary-100 transition-colors flex-shrink-0">
                <Upload className="text-primary-600" size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-bold text-neutral-900 text-lg">Upload My CV</span>
                  <span className="bg-primary-100 text-primary-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    Recommended
                  </span>
                </div>
                <p className="text-neutral-500 text-sm">
                  AI extracts your experience, skills, and education instantly
                </p>
                <p className="text-primary-600 text-xs font-semibold mt-1.5 flex items-center gap-1">
                  <Clock size={11} />
                  ~2 min
                </p>
              </div>
              <ChevronRight className="text-neutral-300 group-hover:text-primary-500 transition-colors mt-1 flex-shrink-0" size={20} />
            </div>
          </motion.button>

          {/* Build Manually */}
          <motion.button
            whileHover={{ scale: 1.01, y: -1 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => { setPhase('form'); setFormStep(1); }}
            className="w-full bg-white border-2 border-neutral-200 hover:border-neutral-400 hover:shadow-sm rounded-2xl p-6 text-left transition-all group cursor-pointer"
          >
            <div className="flex items-start gap-4">
              <div className="bg-neutral-100 rounded-xl p-3 group-hover:bg-neutral-200 transition-colors flex-shrink-0">
                <Edit className="text-neutral-600" size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-bold text-neutral-900 text-lg block mb-1">Build Manually</span>
                <p className="text-neutral-500 text-sm">Enter your career details step by step</p>
              </div>
              <ChevronRight className="text-neutral-300 group-hover:text-neutral-500 transition-colors mt-1 flex-shrink-0" size={20} />
            </div>
          </motion.button>
        </div>

        <div className="flex items-center justify-center gap-2 mt-8 text-neutral-400 text-sm">
          <Shield size={14} />
          <span>Your CV is processed securely and never shared without your consent.</span>
        </div>
      </div>
    </motion.div>
  );

  // ─── Phase 2: Upload ──────────────────────────────────────────────────────

  const renderUpload = () => (
    <motion.div
      key="upload"
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.28 }}
      className="min-h-screen bg-neutral-50 flex"
    >
      {/* Sidebar */}
      <div className="w-72 bg-white border-r border-neutral-200 p-6 flex-col hidden md:flex">
        <Logo size="md" />
        <p className="text-xs text-neutral-400 mt-2 mb-6">
          AI will populate these steps from your CV
        </p>
        <div className="space-y-0.5">
          {UPLOAD_SIDEBAR_STEPS.map((step, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-lg opacity-35">
              <div className="w-6 h-6 rounded-full border-2 border-neutral-200 flex items-center justify-center text-xs font-bold text-neutral-400 flex-shrink-0">
                {i + 1}
              </div>
              <span className="text-sm text-neutral-400 truncate">{step}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto pt-6">
          <div className="bg-primary-50 rounded-xl p-3">
            <p className="text-xs text-primary-700 font-medium">
              Profiles built from a CV are 3x more complete and get matched faster.
            </p>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-xl">
          <button
            onClick={() => setPhase('entry')}
            className="flex items-center gap-1.5 text-neutral-400 hover:text-neutral-600 text-sm mb-7 transition-colors"
          >
            <ChevronLeft size={16} />
            Back
          </button>

          <h2 className="text-2xl font-bold text-neutral-900 mb-2">Upload Your CV</h2>
          <p className="text-neutral-500 mb-8">
            Our AI will analyze your resume and build your career profile in seconds.
          </p>

          {!fileName ? (
            <div
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={e => { e.preventDefault(); setIsDragging(false); simulateFileUpload(); }}
              className={`border-2 border-dashed rounded-2xl p-14 text-center transition-all ${
                isDragging
                  ? 'border-primary-400 bg-primary-50'
                  : 'border-neutral-300 bg-white hover:border-primary-300 hover:bg-neutral-50'
              }`}
            >
              <div className="flex flex-col items-center gap-4">
                <div className={`rounded-2xl p-4 transition-colors ${isDragging ? 'bg-primary-100' : 'bg-neutral-100'}`}>
                  <Upload
                    size={36}
                    className={`transition-colors ${isDragging ? 'text-primary-600' : 'text-neutral-400'}`}
                  />
                </div>
                <div>
                  <p className="text-neutral-800 font-semibold text-lg">
                    {isDragging ? 'Drop your CV here' : 'Drag your CV here'}
                  </p>
                  <p className="text-neutral-400 text-sm mt-1">PDF, DOC, DOCX · Up to 10 MB</p>
                </div>
                <div className="flex items-center gap-3 text-neutral-300 text-sm">
                  <div className="h-px w-14 bg-neutral-200" />
                  <span>or</span>
                  <div className="h-px w-14 bg-neutral-200" />
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={simulateFileUpload}
                  className="bg-primary-600 hover:bg-primary-700 text-white font-bold px-7 py-3 rounded-xl transition-colors"
                >
                  Browse File
                </motion.button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="bg-error-50 border border-error-100 rounded-xl p-3 flex-shrink-0">
                  <FileText size={24} className="text-error-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-neutral-900 truncate text-sm">{fileName}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">{fileSize}</p>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={simulateFileUpload}
                    title="Replace"
                    className="p-1.5 text-neutral-400 hover:text-neutral-600 transition-colors rounded-lg hover:bg-neutral-50"
                  >
                    <RefreshCw size={15} />
                  </button>
                  <button
                    onClick={removeFile}
                    title="Remove"
                    className="p-1.5 text-neutral-400 hover:text-error-500 transition-colors rounded-lg hover:bg-error-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {uploadProgress < 100 ? (
                <div>
                  <div className="flex justify-between text-xs text-neutral-400 mb-1.5">
                    <span>Uploading...</span>
                    <span>{Math.round(Math.min(uploadProgress, 100))}%</span>
                  </div>
                  <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary-500 rounded-full"
                      animate={{ width: `${Math.min(uploadProgress, 100)}%` }}
                      transition={{ duration: 0.15 }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-success-600 text-sm font-semibold">
                  <CheckCircle size={16} />
                  Upload complete · Ready to analyze
                </div>
              )}
            </div>
          )}

          <AnimatePresence>
            {fileName && uploadProgress >= 100 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-5"
              >
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setPhase('processing')}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Sparkles size={18} />
                  Build My Career Profile
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );

  // ─── Phase 3: Processing ──────────────────────────────────────────────────

  const renderProcessing = () => (
    <motion.div
      key="processing"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-white flex flex-col items-center justify-center p-8"
    >
      <div className="w-full max-w-sm">
        {/* Pulsing Logo */}
        <div className="flex justify-center mb-10">
          <div className="relative flex items-center justify-center" style={{ width: 100, height: 100 }}>
            <motion.div
              className="absolute rounded-full bg-primary-100"
              animate={{ scale: [1, 1.6, 1], opacity: [0.7, 0, 0.7] }}
              transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
              style={{ width: 72, height: 72 }}
            />
            <motion.div
              className="absolute rounded-full bg-primary-50"
              animate={{ scale: [1, 1.9, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut', delay: 0.5 }}
              style={{ width: 72, height: 72 }}
            />
            <motion.div
              className="relative z-10 bg-primary-600 rounded-2xl p-4 shadow-md"
              animate={{ rotate: [0, 4, -4, 0], scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
            >
              <Zap size={34} className="text-white" />
            </motion.div>
          </div>
        </div>

        <div className="text-center mb-8">
          <AnimatePresence mode="wait">
            {processingDone ? (
              <motion.h2
                key="done"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold text-neutral-900"
              >
                Your Career Profile is ready to review.
              </motion.h2>
            ) : (
              <motion.div key="processing">
                <h2 className="text-2xl font-bold text-neutral-900 mb-2">
                  Understanding your career...
                </h2>
                <p className="text-neutral-400 text-sm">AI is reading your CV · Usually under a minute</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Stages */}
        <div className="space-y-3 mb-8">
          {PROCESSING_STAGES.map((stage, i) => {
            const isDone = completedStages.has(i);
            const isActive = processingStage === i && !isDone;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-center gap-3"
              >
                <div className="w-5 flex items-center justify-center flex-shrink-0">
                  {isDone ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    >
                      <CheckCircle size={18} className="text-success-500" />
                    </motion.div>
                  ) : isActive ? (
                    <Loader2 size={18} className="text-primary-600 animate-spin" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-neutral-200" />
                  )}
                </div>
                <span className={`text-sm flex-1 transition-all duration-300 ${
                  isDone ? 'text-neutral-700 font-medium' :
                  isActive ? 'text-primary-700 font-bold' :
                  'text-neutral-400'
                }`}>
                  {stage}
                </span>
                {isDone && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-success-500 font-semibold ml-auto"
                  >
                    Done
                  </motion.span>
                )}
              </motion.div>
            );
          })}
        </div>

        <AnimatePresence>
          {processingDone && (
            <motion.button
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.25 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setPhase('form')}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              Review My Profile
              <ArrowRight size={18} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );

  // ─── Form Step Renderers ──────────────────────────────────────────────────

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Personal Information</h3>
        <p className="text-sm text-neutral-500">Tell employers who you are and how to reach you.</p>
      </div>

      {/* Profile Photo */}
      <div className="flex items-center gap-5">
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {(personalInfo.firstName[0] || '?')}{(personalInfo.lastName[0] || '')}
            </span>
          </div>
          <button className="absolute bottom-0 right-0 bg-white border border-neutral-200 rounded-full p-1.5 shadow-sm hover:bg-neutral-50 transition-colors">
            <Camera size={13} className="text-neutral-600" />
          </button>
        </div>
        <div>
          <p className="font-semibold text-neutral-700 text-sm">Profile Photo</p>
          <p className="text-neutral-400 text-xs mt-0.5">JPG or PNG · Max 5 MB</p>
          <button className="text-primary-600 text-xs font-bold hover:text-primary-700 mt-1.5 transition-colors">
            Upload Photo
          </button>
        </div>
      </div>

      {/* Name row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'First Name *', key: 'firstName' as const, placeholder: '' },
          { label: 'Middle Name', key: 'middleName' as const, placeholder: 'Optional' },
          { label: 'Last Name *', key: 'lastName' as const, placeholder: '' },
        ].map(({ label, key, placeholder }) => (
          <div key={key}>
            <label className="block text-xs font-medium text-neutral-500 mb-1">{label}</label>
            <input
              className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
              value={personalInfo[key]}
              onChange={e => setPersonalInfo(p => ({ ...p, [key]: e.target.value }))}
              placeholder={placeholder}
            />
          </div>
        ))}
      </div>

      {/* Headline */}
      <div>
        <label className="block text-xs font-medium text-neutral-500 mb-1">Professional Headline</label>
        <input
          className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
          value={personalInfo.headline}
          onChange={e => setPersonalInfo(p => ({ ...p, headline: e.target.value }))}
          placeholder="e.g. Senior Software Engineer | Fintech specialist"
        />
      </div>

      {/* Email read-only */}
      <div>
        <label className="block text-xs font-medium text-neutral-500 mb-1">Email Address</label>
        <input
          className="w-full border border-neutral-100 rounded-lg px-3 py-2 text-sm bg-neutral-50 text-neutral-400 cursor-not-allowed"
          value={personalInfo.email}
          readOnly
        />
        <p className="text-xs text-neutral-400 mt-1">Email is linked to your account and cannot be changed here.</p>
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-medium text-neutral-500 mb-1">Phone Number</label>
        <div className="flex gap-2">
          <select
            className="border border-neutral-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-primary-400 w-28 flex-shrink-0"
            value={personalInfo.countryCode}
            onChange={e => setPersonalInfo(p => ({ ...p, countryCode: e.target.value }))}
          >
            {[['+1', '🇺🇸'], ['+44', '🇬🇧'], ['+49', '🇩🇪'], ['+61', '🇦🇺'], ['+91', '🇮🇳'], ['+33', '🇫🇷']].map(([code, flag]) => (
              <option key={code} value={code}>{flag} {code}</option>
            ))}
          </select>
          <input
            className="flex-1 border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
            value={personalInfo.phone}
            onChange={e => setPersonalInfo(p => ({ ...p, phone: e.target.value }))}
            placeholder="555-000-0000"
          />
        </div>
      </div>

      {/* Country + City */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-neutral-500 mb-1">Country *</label>
          <select
            className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
            value={personalInfo.country}
            onChange={e => setPersonalInfo(p => ({ ...p, country: e.target.value }))}
          >
            {['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'India', 'Singapore', 'Netherlands', 'Sweden'].map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-500 mb-1">City *</label>
          <input
            className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
            value={personalInfo.city}
            onChange={e => setPersonalInfo(p => ({ ...p, city: e.target.value }))}
          />
        </div>
      </div>

      {/* Current Role */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-neutral-500 mb-1">Current Job Title</label>
          <input
            className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
            value={personalInfo.currentTitle}
            onChange={e => setPersonalInfo(p => ({ ...p, currentTitle: e.target.value }))}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-500 mb-1">Current Company</label>
          <input
            className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
            value={personalInfo.currentCompany}
            onChange={e => setPersonalInfo(p => ({ ...p, currentCompany: e.target.value }))}
          />
        </div>
      </div>

      {/* Years Experience */}
      <div>
        <label className="block text-xs font-medium text-neutral-500 mb-1">Total Years of Experience *</label>
        <select
          className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
          value={personalInfo.yearsExperience}
          onChange={e => setPersonalInfo(p => ({ ...p, yearsExperience: e.target.value }))}
        >
          {Array.from({ length: 15 }, (_, i) => i + 1).map(y => (
            <option key={y} value={String(y)}>{y} year{y !== 1 ? 's' : ''}</option>
          ))}
          <option value="15+">15+ years</option>
        </select>
      </div>

      {/* Optional */}
      <div className="border-t border-neutral-100 pt-5">
        <p className="text-xs font-bold text-neutral-400 uppercase tracking-wide mb-4">Optional Information</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Nationality</label>
            <input
              className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
              value={personalInfo.nationality}
              onChange={e => setPersonalInfo(p => ({ ...p, nationality: e.target.value }))}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">Date of Birth</label>
            <input
              type="date"
              className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
              value={personalInfo.dob}
              onChange={e => setPersonalInfo(p => ({ ...p, dob: e.target.value }))}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Professional Experience</h3>
        <p className="text-sm text-neutral-500">Your work history, AI-extracted and ready to refine.</p>
      </div>

      {!aiHintDismissed && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-ai-50 border border-ai-200 rounded-xl p-4 flex items-start gap-3"
        >
          <Sparkles size={17} className="text-ai-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-ai-800">AI can strengthen your achievements</p>
            <p className="text-xs text-ai-600 mt-0.5">
              Rewrite your achievements with stronger impact metrics and action verbs.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setAiHintDismissed(true)}
              className="text-xs font-bold text-ai-700 bg-ai-100 hover:bg-ai-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Apply
            </button>
            <button
              onClick={() => setAiHintDismissed(true)}
              className="text-neutral-400 hover:text-neutral-600 p-0.5 transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}

      <div className="space-y-4">
        {experiences.map(exp => (
          <ExperienceCard
            key={exp.id}
            exp={exp}
            onUpdate={(field, value) => updateExperience(exp.id, field, value)}
            onRemove={() => setExperiences(prev => prev.filter(e => e.id !== exp.id))}
            onAddSkill={skill => {
              setExperiences(prev => prev.map(e =>
                e.id === exp.id && !e.skills.includes(skill)
                  ? { ...e, skills: [...e.skills, skill] }
                  : e
              ));
            }}
            onRemoveSkill={skill => {
              setExperiences(prev => prev.map(e =>
                e.id === exp.id
                  ? { ...e, skills: e.skills.filter(s => s !== skill) }
                  : e
              ));
            }}
          />
        ))}
      </div>

      <button
        onClick={addExperience}
        className="w-full border-2 border-dashed border-neutral-200 hover:border-primary-300 rounded-xl py-4 flex items-center justify-center gap-2 text-neutral-400 hover:text-primary-600 transition-all"
      >
        <Plus size={18} />
        <span className="text-sm font-bold">Add Experience</span>
      </button>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Education</h3>
        <p className="text-sm text-neutral-500">Your academic background and qualifications.</p>
      </div>

      <div className="space-y-4">
        {educations.map(edu => (
          <EducationCard
            key={edu.id}
            edu={edu}
            onUpdate={(field, value) => updateEducation(edu.id, field, value)}
            onRemove={() => setEducations(prev => prev.filter(e => e.id !== edu.id))}
          />
        ))}
      </div>

      <button
        onClick={addEducation}
        className="w-full border-2 border-dashed border-neutral-200 hover:border-primary-300 rounded-xl py-4 flex items-center justify-center gap-2 text-neutral-400 hover:text-primary-600 transition-all"
      >
        <Plus size={18} />
        <span className="text-sm font-bold">Add Education</span>
      </button>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Skills</h3>
        <p className="text-sm text-neutral-500">Confirmed from your profile plus AI-suggested additions.</p>
      </div>

      {/* Confirmed Skills */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h4 className="text-sm font-bold text-neutral-700">Confirmed Skills</h4>
          <span className="bg-success-50 text-success-700 text-xs font-bold px-2 py-0.5 rounded-full border border-success-200">
            {confirmedSkills.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <AnimatePresence>
            {confirmedSkills.map(skill => (
              <motion.button
                key={skill}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                onClick={() => setConfirmedSkills(prev => prev.filter(s => s !== skill))}
                className="flex items-center gap-1.5 bg-primary-50 hover:bg-error-50 text-primary-700 hover:text-error-600 border border-primary-200 hover:border-error-200 rounded-full px-3 py-1.5 text-xs font-bold transition-all group"
              >
                {skill}
                <X size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        <p className="text-xs text-neutral-400 mt-2">Click any skill to remove it</p>
      </div>

      {/* AI Suggested Skills */}
      {suggestedSkills.length > 0 && (
        <div className="bg-ai-50 border border-ai-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={15} className="text-ai-600" />
            <h4 className="text-sm font-bold text-ai-800">AI Suggested Skills</h4>
            <span className="text-xs text-ai-500">Based on your experience</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestedSkills.map(skill => (
              <div
                key={skill.name}
                className="flex items-center gap-1.5 bg-white border border-ai-200 rounded-full pl-3 pr-1.5 py-1.5 shadow-sm"
              >
                <span className="text-xs font-bold text-neutral-700">{skill.name}</span>
                <button
                  onClick={() => {
                    setConfirmedSkills(prev => [...prev, skill.name]);
                    setSuggestedSkills(prev => prev.filter(s => s.name !== skill.name));
                  }}
                  className="w-5 h-5 flex items-center justify-center rounded-full bg-success-100 hover:bg-success-200 text-success-600 transition-colors"
                  title="Add"
                >
                  <Plus size={12} />
                </button>
                <button
                  onClick={() => setSuggestedSkills(prev => prev.filter(s => s.name !== skill.name))}
                  className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-neutral-100 text-neutral-400 transition-colors"
                  title="Dismiss"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Skill */}
      <div>
        <h4 className="text-sm font-bold text-neutral-700 mb-2">Add a Skill</h4>
        <div className="flex gap-2">
          <input
            className="flex-1 border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
            placeholder="Type a skill and press Enter..."
            value={newSkillInput}
            onChange={e => setNewSkillInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addNewSkill()}
          />
          <button
            onClick={addNewSkill}
            className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );

  const renderStep5 = () => (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Languages & Certifications</h3>
        <p className="text-sm text-neutral-500">Showcase your linguistic abilities and professional credentials.</p>
      </div>

      {/* Languages */}
      <div>
        <h4 className="text-base font-bold text-neutral-800 mb-4">Languages</h4>
        <div className="space-y-3">
          {languages.map(lang => (
            <div key={lang.id} className="flex items-center gap-3">
              <div className="flex-1 grid grid-cols-2 gap-3">
                <input
                  className="border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                  value={lang.language}
                  onChange={e => updateLanguage(lang.id, 'language', e.target.value)}
                  placeholder="Language"
                />
                <select
                  className="border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                  value={lang.proficiency}
                  onChange={e => updateLanguage(lang.id, 'proficiency', e.target.value)}
                >
                  {['Native', 'Fluent', 'Professional', 'Conversational', 'Basic'].map(p => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setLanguages(prev => prev.filter(l => l.id !== lang.id))}
                className="text-neutral-300 hover:text-error-500 transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-error-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addLanguage}
          className="mt-3 text-primary-600 hover:text-primary-700 text-sm font-bold flex items-center gap-1.5 transition-colors"
        >
          <Plus size={14} />
          Add Language
        </button>
      </div>

      {/* Certifications */}
      <div>
        <h4 className="text-base font-bold text-neutral-800 mb-4">Certifications</h4>
        <div className="space-y-4">
          {certifications.map(cert => (
            <div key={cert.id} className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award size={15} className="text-primary-600" />
                  <span className="text-sm font-bold text-neutral-800">
                    {cert.name || 'New Certification'}
                  </span>
                </div>
                <button
                  onClick={() => setCertifications(prev => prev.filter(c => c.id !== cert.id))}
                  className="text-neutral-300 hover:text-error-500 transition-colors p-1 rounded-lg hover:bg-error-50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Certification Name</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 bg-white"
                    value={cert.name}
                    onChange={e => updateCertification(cert.id, 'name', e.target.value)}
                    placeholder="e.g. AWS Solutions Architect"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Issuing Organization</label>
                  <input
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 bg-white"
                    value={cert.organization}
                    onChange={e => updateCertification(cert.id, 'organization', e.target.value)}
                    placeholder="e.g. Amazon Web Services"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">Issue Date</label>
                  <input
                    type="month"
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 bg-white"
                    value={cert.issueDate}
                    onChange={e => updateCertification(cert.id, 'issueDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-500 mb-1">
                    Expiry Date <span className="font-normal text-neutral-400">(optional)</span>
                  </label>
                  <input
                    type="month"
                    className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 bg-white"
                    value={cert.expiry}
                    onChange={e => updateCertification(cert.id, 'expiry', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 mb-1">Credential URL</label>
                <div className="flex items-center gap-2 bg-white border border-neutral-200 rounded-lg px-3 py-2 focus-within:border-primary-400">
                  <Link size={13} className="text-neutral-400 flex-shrink-0" />
                  <input
                    className="flex-1 text-sm focus:outline-none"
                    value={cert.url}
                    onChange={e => updateCertification(cert.id, 'url', e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={addCertification}
          className="mt-3 text-primary-600 hover:text-primary-700 text-sm font-bold flex items-center gap-1.5 transition-colors"
        >
          <Plus size={14} />
          Add Certification
        </button>
      </div>
    </div>
  );

  const renderStep6 = () => {
    const jobStatusOpts = ['Actively Looking', 'Open to Opportunities', 'Exploring Options', 'Not Currently Looking'];
    const workPrefOpts = ['Remote', 'Hybrid', 'Onsite'];
    const empTypeOpts = ['Full-Time', 'Part-Time', 'Contract'];
    const noticePeriodOpts = ['Immediately', '1 week', '2 weeks', '1 month', '2 months', '3 months+'];

    return (
      <div className="space-y-7">
        <div>
          <h3 className="text-xl font-bold text-neutral-900 mb-1">Career Preferences</h3>
          <p className="text-sm text-neutral-500">Help us find the opportunities that fit your life and goals.</p>
        </div>

        {/* Job Search Status */}
        <div>
          <label className="block text-sm font-bold text-neutral-700 mb-3">Job Search Status</label>
          <div className="flex flex-wrap gap-2">
            {jobStatusOpts.map(s => (
              <button
                key={s}
                onClick={() => setJobSearchStatus(s)}
                className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                  jobSearchStatus === s
                    ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Desired Roles */}
        <div>
          <label className="block text-sm font-bold text-neutral-700 mb-2">Desired Roles</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {desiredRoles.map(role => (
              <span
                key={role}
                className="flex items-center gap-1.5 bg-neutral-100 text-neutral-700 rounded-full px-3 py-1.5 text-sm font-medium"
              >
                {role}
                <button onClick={() => setDesiredRoles(prev => prev.filter(r => r !== role))}>
                  <X size={12} className="text-neutral-400 hover:text-neutral-700" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
              placeholder="Add a desired role..."
              value={newRoleInput}
              onChange={e => setNewRoleInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addDesiredRole()}
            />
            <button
              onClick={addDesiredRole}
              className="bg-neutral-100 hover:bg-neutral-200 text-neutral-600 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
            >
              Add
            </button>
          </div>
        </div>

        {/* Work Preference */}
        <div>
          <label className="block text-sm font-bold text-neutral-700 mb-3">Work Preference</label>
          <div className="flex gap-2 flex-wrap">
            {workPrefOpts.map(pref => (
              <button
                key={pref}
                onClick={() => toggleWorkPreference(pref)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                  workPreferences.includes(pref)
                    ? 'bg-primary-50 text-primary-700 border-primary-300'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {workPreferences.includes(pref) && <Check size={13} />}
                {pref}
              </button>
            ))}
          </div>
        </div>

        {/* Employment Type */}
        <div>
          <label className="block text-sm font-bold text-neutral-700 mb-3">Employment Type</label>
          <div className="flex gap-2 flex-wrap">
            {empTypeOpts.map(type => (
              <button
                key={type}
                onClick={() => toggleEmploymentType(type)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                  employmentTypes.includes(type)
                    ? 'bg-primary-50 text-primary-700 border-primary-300'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                }`}
              >
                {employmentTypes.includes(type) && <Check size={13} />}
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Salary */}
        <div>
          <label className="block text-sm font-bold text-neutral-700 mb-3">Salary Expectation</label>
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Currency</label>
              <select
                className="w-full border border-neutral-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-primary-400"
                value={salaryCurrency}
                onChange={e => setSalaryCurrency(e.target.value)}
              >
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Minimum</label>
              <input
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                value={salaryMin}
                onChange={e => setSalaryMin(e.target.value)}
                placeholder="180,000"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Preferred</label>
              <input
                className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
                value={salaryPreferred}
                onChange={e => setSalaryPreferred(e.target.value)}
                placeholder="220,000"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">Period</label>
              <select
                className="w-full border border-neutral-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-primary-400"
                value={salaryPeriod}
                onChange={e => setSalaryPeriod(e.target.value)}
              >
                {['Annual', 'Monthly', 'Hourly'].map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Notice Period + Available From */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-neutral-700 mb-2">Notice Period</label>
            <select
              className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
              value={noticePeriod}
              onChange={e => setNoticePeriod(e.target.value)}
            >
              {noticePeriodOpts.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-neutral-700 mb-2">Available From</label>
            <input
              type="date"
              className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
              value={availableFrom}
              onChange={e => setAvailableFrom(e.target.value)}
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="border-t border-neutral-100 pt-5 space-y-4">
          <ToggleRow
            label="Willing to Relocate"
            description="Open to moving to a new city or country for the right role"
            value={willingToRelocate}
            onChange={setWillingToRelocate}
          />
          <ToggleRow
            label="Open to International Opportunities"
            description="Consider roles in countries outside your current location"
            value={openToInternational}
            onChange={setOpenToInternational}
          />
        </div>
      </div>
    );
  };

  const renderStep7 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-neutral-900 mb-1">Career Direction</h3>
        <p className="text-sm text-neutral-500">Where would you like your career to go?</p>
      </div>

      <div className="space-y-3">
        {CAREER_DIRECTION_OPTIONS.map((option, i) => {
          const Icon = option.icon;
          const selected = careerDirectionIndex === i;
          return (
            <motion.button
              key={i}
              whileHover={{ scale: 1.005 }}
              whileTap={{ scale: 0.995 }}
              onClick={() => setCareerDirectionIndex(i)}
              className={`w-full text-left rounded-xl border-2 p-4 transition-all ${
                selected
                  ? 'border-primary-400 bg-primary-50 shadow-sm'
                  : 'border-neutral-200 bg-white hover:border-neutral-300 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`rounded-xl p-3 flex-shrink-0 transition-colors ${selected ? 'bg-primary-100' : 'bg-neutral-100'}`}>
                  <Icon size={20} className={selected ? 'text-primary-600' : 'text-neutral-500'} />
                </div>
                <div className="flex-1">
                  <p className={`font-bold text-sm ${selected ? 'text-primary-900' : 'text-neutral-800'}`}>
                    {option.title}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">{option.desc}</p>
                </div>
                <AnimatePresence>
                  {selected && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="flex-shrink-0"
                    >
                      <CheckCircle size={18} className="text-primary-600" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.button>
          );
        })}
      </div>

      <div>
        <label className="block text-sm font-bold text-neutral-700 mb-2">
          Desired Future Role{' '}
          <span className="font-normal text-neutral-400">(Optional)</span>
        </label>
        <input
          className="w-full border border-neutral-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100"
          placeholder="e.g. VP of Engineering, CTO, Staff Engineer..."
          value={desiredFutureRole}
          onChange={e => setDesiredFutureRole(e.target.value)}
        />
      </div>
    </div>
  );

  const renderStep8 = () => {
    const r = 54;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - 0.87);

    const sections: Array<{ label: string; status: 'complete' | 'warning' | 'missing' }> = [
      { label: 'Personal Information', status: 'complete' },
      { label: 'Professional Experience', status: 'complete' },
      { label: 'Education', status: 'complete' },
      { label: 'Skills', status: 'complete' },
      { label: 'Languages & Certifications', status: 'complete' },
      { label: 'Career Preferences', status: 'warning' },
      { label: 'Career Direction', status: 'complete' },
      { label: 'Profile Photo', status: 'missing' },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-neutral-900 mb-1">Profile Review</h3>
          <p className="text-sm text-neutral-500">Your profile is nearly complete. Review before going live.</p>
        </div>

        <div className="flex gap-5 items-start">
          {/* SVG Ring */}
          <div className="flex-shrink-0 flex flex-col items-center">
            <svg width={130} height={130} viewBox="0 0 130 130">
              <circle cx={65} cy={65} r={r} fill="none" stroke="#e5e7eb" strokeWidth={10} />
              <g transform="rotate(-90 65 65)">
                <motion.circle
                  cx={65}
                  cy={65}
                  r={r}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={{ strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 1.3, ease: 'easeOut', delay: 0.3 }}
                />
              </g>
              <text x={65} y={61} textAnchor="middle" fontSize={22} fontWeight="bold" fill="#111827">87%</text>
              <text x={65} y={78} textAnchor="middle" fontSize={11} fill="#9ca3af">Complete</text>
            </svg>
            <p className="text-xs text-neutral-400 text-center -mt-1">Profile Strength</p>
          </div>

          {/* Profile Preview */}
          <div className="flex-1 bg-neutral-50 border border-neutral-100 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center flex-shrink-0">
                <span className="text-base font-bold text-white">
                  {(personalInfo.firstName[0] || '?')}{(personalInfo.lastName[0] || '')}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-bold text-neutral-900 text-sm">
                  {personalInfo.firstName} {personalInfo.lastName}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{personalInfo.headline}</p>
                <p className="text-xs text-neutral-400 flex items-center gap-1 mt-1.5">
                  <MapPin size={10} />
                  {personalInfo.city}, {personalInfo.country}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section Status List */}
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100">
            <h4 className="text-sm font-bold text-neutral-700">Section Status</h4>
          </div>
          <div className="divide-y divide-neutral-50">
            {sections.map(({ label, status }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3">
                {status === 'complete' && <CheckCircle size={16} className="text-success-500 flex-shrink-0" />}
                {status === 'warning' && <AlertCircle size={16} className="text-warning-500 flex-shrink-0" />}
                {status === 'missing' && <XCircle size={16} className="text-error-400 flex-shrink-0" />}
                <span className={`text-sm flex-1 ${
                  status === 'complete' ? 'text-neutral-700' :
                  status === 'warning' ? 'text-warning-700' :
                  'text-error-600'
                }`}>
                  {label}
                </span>
                <span className={`text-xs font-bold ${
                  status === 'complete' ? 'text-success-600' :
                  status === 'warning' ? 'text-warning-600' :
                  'text-error-500'
                }`}>
                  {status === 'complete' ? 'Complete' : status === 'warning' ? 'Incomplete' : 'Missing'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setPhase('celebration')}
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          Complete My Career Profile
          <ArrowRight size={18} />
        </motion.button>
      </div>
    );
  };

  // ─── Phase 4: Form (wrapper) ──────────────────────────────────────────────

  const STEP_RENDERERS = [
    renderStep1, renderStep2, renderStep3, renderStep4,
    renderStep5, renderStep6, renderStep7, renderStep8,
  ];

  const renderForm = () => (
    <motion.div
      key="form"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-neutral-50 flex flex-col"
    >
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="flex items-center px-5 py-3 gap-4">
          <Logo size="sm" />
          <div className="flex-1 flex justify-center">
            <span className="text-xs text-neutral-400 flex items-center gap-1.5">
              <Save size={11} className="text-neutral-300" />
              Saved just now
            </span>
          </div>
          <button className="text-sm font-semibold text-neutral-500 hover:text-neutral-700 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-neutral-50">
            <Save size={14} />
            Save & Exit
          </button>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-neutral-100">
          <motion.div
            className="h-full bg-gradient-to-r from-primary-500 to-primary-400"
            animate={{ width: `${(formStep / 8) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar — 64px collapsed, 216px expanded */}
        <motion.aside
          animate={{ width: sidebarCollapsed ? 64 : 216 }}
          transition={{ duration: 0.22, ease: 'easeInOut' }}
          className="bg-white border-r border-neutral-200 py-3 relative flex-shrink-0 overflow-hidden hidden md:flex flex-col"
        >
          <button
            onClick={() => setSidebarCollapsed(c => !c)}
            className="absolute top-2.5 right-2 p-1.5 text-neutral-300 hover:text-neutral-500 hover:bg-neutral-50 rounded-lg transition-all z-10"
          >
            {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
          <div className="mt-8 space-y-0.5 px-2">
            {FORM_STEPS.map((step, i) => {
              const n = i + 1;
              const Icon = step.icon;
              const active = formStep === n;
              const done = formStep > n;
              return (
                <button
                  key={i}
                  onClick={() => setFormStep(n)}
                  title={sidebarCollapsed ? step.label : undefined}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-2 py-2.5 transition-all text-left ${
                    active ? 'bg-primary-50 text-primary-700' :
                    done ? 'text-success-600 hover:bg-success-50' :
                    'text-neutral-400 hover:bg-neutral-50'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
                    active ? 'bg-primary-600 text-white' :
                    done ? 'bg-success-100 text-success-600' :
                    'bg-neutral-100 text-neutral-400'
                  }`}>
                    {done ? <Check size={12} /> : n}
                  </div>
                  {!sidebarCollapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.05 }}
                      className="text-xs font-semibold truncate"
                    >
                      {step.label}
                    </motion.span>
                  )}
                </button>
              );
            })}
          </div>
        </motion.aside>

        {/* Main form area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <div className="flex-1">
            <div className="max-w-2xl mx-auto p-6 pb-28">
              <AnimatePresence mode="wait">
                <motion.div
                  key={formStep}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.18 }}
                >
                  {STEP_RENDERERS[formStep - 1]()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Nav */}
          <div className="sticky bottom-0 bg-white border-t border-neutral-200 px-6 py-4 z-20">
            <div className="max-w-2xl mx-auto flex items-center gap-4">
              <button
                onClick={() => setFormStep(p => Math.max(1, p - 1))}
                disabled={formStep === 1}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm font-bold"
              >
                <ChevronLeft size={16} />
                Back
              </button>

              {/* Step dots */}
              <div className="flex-1 flex items-center justify-center gap-1.5">
                {FORM_STEPS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setFormStep(i + 1)}
                    className={`rounded-full transition-all duration-200 ${
                      formStep === i + 1 ? 'w-5 h-2 bg-primary-600' :
                      formStep > i + 1 ? 'w-2 h-2 bg-success-400' :
                      'w-2 h-2 bg-neutral-200 hover:bg-neutral-300'
                    }`}
                  />
                ))}
              </div>

              {formStep < 8 ? (
                <button
                  onClick={() => setFormStep(p => Math.min(8, p + 1))}
                  className="flex items-center gap-1.5 bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors"
                >
                  Save & Continue
                  <ChevronRight size={16} />
                </button>
              ) : (
                <div className="w-36" />
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );

  // ─── Phase 5: Celebration ─────────────────────────────────────────────────

  const renderCelebration = () => (
    <motion.div
      key="celebration"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-white flex flex-col items-center justify-center p-6 relative overflow-hidden"
    >
      {/* CSS Confetti */}
      <style>{`
        @keyframes confetti-fall {
          0%   { transform: translateY(-60px) rotate(0deg);   opacity: 1; }
          80%  { opacity: 0.8; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
      `}</style>

      {CONFETTI_PIECES.map(p => (
        <div
          key={p.id}
          className="fixed pointer-events-none"
          style={{
            left: p.left,
            top: '-20px',
            width: p.width,
            height: p.height,
            backgroundColor: p.color,
            borderRadius: p.id % 3 === 0 ? '50%' : p.id % 3 === 1 ? '2px' : '1px',
            animation: `confetti-fall ${p.duration} ${p.delay} ease-in forwards`,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}

      <div className="relative z-10 w-full max-w-md text-center">
        {/* Animated Checkmark with pulse rings */}
        <div className="flex justify-center mb-8">
          <div className="relative flex items-center justify-center" style={{ width: 110, height: 110 }}>
            <motion.div
              className="absolute rounded-full bg-success-100"
              animate={{ scale: [1, 2.2, 2.2], opacity: [0.7, 0, 0] }}
              transition={{ repeat: Infinity, duration: 2.6, ease: 'easeOut', delay: 0.6 }}
              style={{ width: 80, height: 80 }}
            />
            <motion.div
              className="absolute rounded-full bg-success-50"
              animate={{ scale: [1, 2.7, 2.7], opacity: [0.5, 0, 0] }}
              transition={{ repeat: Infinity, duration: 2.6, ease: 'easeOut', delay: 1 }}
              style={{ width: 80, height: 80 }}
            />
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.15 }}
              className="relative z-10 bg-success-500 rounded-full flex items-center justify-center shadow-lg"
              style={{ width: 82, height: 82 }}
            >
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 20 }}
              >
                <Check size={40} strokeWidth={3} className="text-white" />
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Text */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <h1 className="text-3xl font-bold text-neutral-900 mb-3">
            Your Career Profile is ready.
          </h1>
          <p className="text-neutral-500 mb-8 leading-relaxed">
            You're set to start receiving personalized job matches and AI-powered career guidance.
          </p>
        </motion.div>

        {/* Profile Strength Bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-neutral-50 border border-neutral-100 rounded-2xl p-5 mb-5 text-left"
        >
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-bold text-neutral-700">Profile Strength</span>
            <span className="text-sm font-bold text-primary-600">87%</span>
          </div>
          <div className="h-3 bg-neutral-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: '87%' }}
              transition={{ duration: 1.1, delay: 0.85, ease: 'easeOut' }}
            />
          </div>
          <p className="text-xs text-neutral-400 mt-2">
            Strong · Employers recommend profiles above 80%
          </p>
        </motion.div>

        {/* Improvement Suggestion Cards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
          className="grid grid-cols-2 gap-3 mb-7"
        >
          {[
            { icon: Camera, title: 'Add Profile Photo', desc: 'Profiles with photos get 3× more views', color: 'text-warning-600', bg: 'bg-warning-50' },
            { icon: Award, title: 'More Certifications', desc: 'Build credibility with employers', color: 'text-primary-600', bg: 'bg-primary-50' },
            { icon: Globe, title: 'Complete Preferences', desc: 'Get better matched to relevant roles', color: 'text-ai-600', bg: 'bg-ai-50' },
            { icon: TrendingUp, title: 'Strengthen Achievements', desc: 'Use metrics to show your impact', color: 'text-success-600', bg: 'bg-success-50' },
          ].map(({ icon: Icon, title, desc, color, bg }) => (
            <div key={title} className={`${bg} rounded-xl p-4 text-left`}>
              <div className={`${color} mb-2`}>
                <Icon size={18} />
              </div>
              <p className="text-xs font-bold text-neutral-800 mb-1">{title}</p>
              <p className="text-xs text-neutral-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/candidate/home')}
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          Take Me to My Career Home
          <ArrowRight size={18} />
        </motion.button>
      </div>
    </motion.div>
  );

  // ─── Main Render ──────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-neutral-50">
      <AnimatePresence mode="wait">
        {phase === 'entry' && renderEntry()}
        {phase === 'upload' && renderUpload()}
        {phase === 'processing' && renderProcessing()}
        {phase === 'form' && renderForm()}
        {phase === 'celebration' && renderCelebration()}
      </AnimatePresence>
    </div>
  );
}
