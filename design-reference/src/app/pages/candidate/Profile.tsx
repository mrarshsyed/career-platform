import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Edit3,
  Download,
  Eye,
  CheckCircle,
  AlertCircle,
  Plus,
  MapPin,
  Calendar,
  Award,
  X,
  Shield,
  Sparkles,
  Globe,
  BookOpen,
  Clock,
  ArrowRight,
  FileText,
  TrendingUp,
} from 'lucide-react';

const TABS = [
  'Overview',
  'Experience',
  'Education',
  'Skills',
  'Languages',
  'Certifications',
  'Resume',
  'Career Preferences',
  'Assessments',
  'Career Activity',
];

const SKILL_DATA: { name: string; level: string }[] = [
  { name: 'Python', level: 'Expert' },
  { name: 'TypeScript', level: 'Expert' },
  { name: 'React', level: 'Expert' },
  { name: 'Node.js', level: 'Advanced' },
  { name: 'AWS', level: 'Advanced' },
  { name: 'PostgreSQL', level: 'Advanced' },
  { name: 'Docker', level: 'Intermediate' },
  { name: 'Kubernetes', level: 'Intermediate' },
];

const levelColor: Record<string, string> = {
  Expert: 'bg-primary-100 text-primary-700',
  Advanced: 'bg-secondary-100 text-secondary-700',
  Intermediate: 'bg-ai-100 text-ai-700',
  Beginner: 'bg-neutral-100 text-neutral-600',
};

function SkillChip({ name, level }: { name: string; level: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-100 text-primary-800 rounded-full text-sm font-medium">
      {name}
      <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${levelColor[level]}`}>
        {level}
      </span>
    </span>
  );
}

// SVG ring: 87% profile strength
function ProfileRing({ pct }: { pct: number }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#e7e5e4" strokeWidth="7" />
        <circle
          cx="44"
          cy="44"
          r={r}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 44 44)"
        />
        <text x="44" y="49" textAnchor="middle" fontSize="15" fontWeight="700" fill="#292524">
          {pct}%
        </text>
      </svg>
      <span className="text-xs text-neutral-500 font-medium text-center">Profile Strength</span>
    </div>
  );
}

// ---- TAB CONTENT ----

function OverviewTab() {
  const completeness = [
    { label: 'Basic Info', done: true },
    { label: 'Work Experience', done: true },
    { label: 'Education', done: true },
    { label: 'Skills', done: true },
    { label: 'Resume', done: true },
    { label: 'Career Preferences', done: false },
    { label: 'Certifications', done: false },
    { label: 'Languages', done: true },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left */}
      <div className="lg:col-span-2 space-y-6">
        {/* Summary */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-3">Professional Summary</h3>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Senior Software Engineer with 7+ years of experience building scalable distributed
            systems and developer tools. Currently leading platform infrastructure at Stripe,
            where I've improved deployment reliability by 40% and reduced p99 latency by 60%.
            Passionate about developer experience, open-source, and mentoring engineers.
          </p>
        </div>

        {/* Top Skills */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-4">Top Skills</h3>
          <div className="flex flex-wrap gap-2">
            {SKILL_DATA.map((s) => (
              <SkillChip key={s.name} name={s.name} level={s.level} />
            ))}
          </div>
        </div>

        {/* Work History Preview */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-4">Work History</h3>
          <div className="space-y-4">
            {[
              { title: 'Senior Software Engineer', company: 'Stripe', dates: '2021 – Present', location: 'Remote' },
              { title: 'Software Engineer', company: 'Linear', dates: '2018 – 2021', location: 'San Francisco, CA' },
            ].map((w) => (
              <div key={w.company} className="flex items-start gap-3 pb-4 border-b border-neutral-100 last:border-0 last:pb-0">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-primary-700">{w.company[0]}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-neutral-900">{w.title}</p>
                  <p className="text-sm text-neutral-600">{w.company} · {w.dates}</p>
                  <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {w.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education Preview */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-4">Education</h3>
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-warning-100 to-warning-200 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-warning-700" />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-900">B.S. Computer Science</p>
              <p className="text-sm text-neutral-600">UC Berkeley · 2012 – 2016</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="space-y-6">
        {/* Completeness */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-4">Profile Completeness</h3>
          <ul className="space-y-2">
            {completeness.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-sm">
                {c.done ? (
                  <CheckCircle className="w-4 h-4 text-success-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-warning-500 shrink-0" />
                )}
                <span className={c.done ? 'text-neutral-700' : 'text-warning-700'}>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Stats */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-neutral-900 mb-4">Quick Stats</h3>
          <div className="space-y-3">
            {[
              { label: 'Applications', value: '7' },
              { label: 'Assessments completed', value: '2' },
              { label: 'Profile views this week', value: '14' },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">{s.label}</span>
                <span className="font-bold text-neutral-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExperienceTab() {
  const experiences = [
    {
      title: 'Senior Software Engineer',
      company: 'Stripe',
      dates: '2021 – Present',
      duration: '3 yrs',
      location: 'Remote',
      type: 'Full-time',
      aiExtracted: true,
      description:
        'Leading platform infrastructure and developer tooling for Stripe\'s core payment processing systems. Architect and maintain services handling millions of transactions per day.',
      achievements: [
        'Improved deployment reliability by 40%, reducing production incidents by 3x',
        'Reduced p99 API latency by 60% through query optimization and caching',
        'Led migration of 15 microservices to Kubernetes, saving $200k/year in infrastructure costs',
      ],
      skills: ['Python', 'TypeScript', 'AWS', 'Kubernetes', 'PostgreSQL'],
    },
    {
      title: 'Software Engineer',
      company: 'Linear',
      dates: '2018 – 2021',
      duration: '3 yrs',
      location: 'San Francisco, CA',
      type: 'Full-time',
      aiExtracted: false,
      description:
        'Full-stack engineer on the core product team. Built real-time collaboration features and performance improvements that became central to Linear\'s growth.',
      achievements: [
        'Built real-time sync engine handling 10k concurrent users with <100ms latency',
        'Redesigned data layer reducing load times by 70%',
        'Shipped GitHub and Figma integrations used by 80% of customers',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'GraphQL', 'Redis'],
    },
    {
      title: 'Junior Developer',
      company: 'TechStartup Inc',
      dates: '2016 – 2018',
      duration: '2 yrs',
      location: 'San Francisco, CA',
      type: 'Full-time',
      aiExtracted: false,
      description:
        'First engineering hire at a Series A startup. Contributed to building the core product from scratch and scaling it to first 10,000 users.',
      achievements: [
        'Developed the MVP that raised $3M seed round',
        'Built automated CI/CD pipeline reducing deployment time from 2 hours to 10 minutes',
        'Grew user base from 0 to 10,000 in 18 months',
      ],
      skills: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
    },
  ];

  return (
    <div className="space-y-4">
      {experiences.map((exp) => (
        <div key={exp.company} className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-primary-700">{exp.company[0]}</span>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-semibold text-neutral-900">{exp.title}</h3>
                  {exp.aiExtracted && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-ai-100 text-ai-700 rounded-full text-xs font-semibold">
                      <Sparkles className="w-3 h-3" /> AI Extracted
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-600 font-medium">{exp.company}</p>
                <p className="text-xs text-neutral-400 flex items-center gap-2 mt-1 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {exp.dates} · {exp.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {exp.location}
                  </span>
                  <span className="px-2 py-0.5 bg-neutral-100 rounded-full">{exp.type}</span>
                </p>
              </div>
            </div>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors shrink-0">
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
          </div>

          <p className="text-sm text-neutral-600 mt-4 leading-relaxed">{exp.description}</p>

          <ul className="mt-3 space-y-1.5">
            {exp.achievements.map((a) => (
              <li key={a} className="flex items-start gap-2 text-sm text-neutral-600">
                <span className="text-primary-500 mt-0.5">•</span>
                {a}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-1.5 mt-4">
            {exp.skills.map((s) => (
              <span key={s} className="px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs font-medium">
                {s}
              </span>
            ))}
          </div>
        </div>
      ))}

      {/* Add Experience */}
      <button className="w-full border-2 border-dashed border-neutral-300 rounded-2xl p-6 text-neutral-400 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
        <Plus className="w-4 h-4" /> Add Experience
      </button>
    </div>
  );
}

function EducationTab() {
  const educations = [
    {
      degree: 'B.S. Computer Science',
      school: 'University of California, Berkeley',
      dates: '2012 – 2016',
      gpa: '3.8 / 4.0',
      activities: 'ACM Club President, Hackathon Organizer',
    },
    {
      degree: 'Online Certification Program',
      school: 'Coursera / Stanford University',
      dates: '2020',
      gpa: null,
      activities: 'Machine Learning Specialization',
    },
  ];

  return (
    <div className="space-y-4">
      {educations.map((edu) => (
        <div key={edu.school} className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warning-100 to-warning-200 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-neutral-900">{edu.degree}</h3>
                <p className="text-sm text-neutral-600">{edu.school}</p>
                <p className="text-xs text-neutral-400 flex items-center gap-1 mt-1">
                  <Calendar className="w-3 h-3" /> {edu.dates}
                </p>
                {edu.gpa && <p className="text-xs text-neutral-500 mt-1">GPA: {edu.gpa}</p>}
                <p className="text-xs text-neutral-500 mt-1">{edu.activities}</p>
              </div>
            </div>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors shrink-0">
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
          </div>
        </div>
      ))}
      <button className="w-full border-2 border-dashed border-neutral-300 rounded-2xl p-6 text-neutral-400 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
        <Plus className="w-4 h-4" /> Add Education
      </button>
    </div>
  );
}

const ALL_SKILLS: { name: string; level: string }[] = [
  { name: 'Python', level: 'Expert' },
  { name: 'TypeScript', level: 'Expert' },
  { name: 'React', level: 'Expert' },
  { name: 'REST APIs', level: 'Expert' },
  { name: 'Node.js', level: 'Advanced' },
  { name: 'AWS', level: 'Advanced' },
  { name: 'PostgreSQL', level: 'Advanced' },
  { name: 'System Design', level: 'Advanced' },
  { name: 'CI/CD', level: 'Advanced' },
  { name: 'Docker', level: 'Intermediate' },
  { name: 'Kubernetes', level: 'Intermediate' },
  { name: 'GraphQL', level: 'Intermediate' },
  { name: 'Redis', level: 'Intermediate' },
  { name: 'Leadership', level: 'Intermediate' },
];

const AI_SUGGESTED = ['Terraform', 'Kafka', 'gRPC', 'Go'];

function SkillsTab() {
  const [dismissed, setDismissed] = useState<string[]>([]);

  return (
    <div className="space-y-6">
      {/* Confirmed Skills */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-semibold text-neutral-900 mb-4">
          Confirmed Skills <span className="text-neutral-400 font-normal text-sm">({ALL_SKILLS.length})</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {ALL_SKILLS.map((s) => (
            <SkillChip key={s.name} name={s.name} level={s.level} />
          ))}
        </div>
      </div>

      {/* AI Suggested */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-ai-500" />
          <h3 className="text-base font-semibold text-neutral-900">AI Suggested Skills</h3>
          <span className="text-xs text-neutral-400">Based on your experience</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {AI_SUGGESTED.filter((s) => !dismissed.includes(s)).map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-ai-50 border border-ai-200 text-ai-700 rounded-full text-sm font-medium"
            >
              {s}
              <button
                onClick={() => setDismissed((d) => [...d, s])}
                className="hover:text-ai-900 ml-0.5"
                aria-label={`Dismiss ${s}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Verified */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-semibold text-neutral-900 mb-4">Verified Skills</h3>
        <div className="flex items-center gap-3 p-3 bg-success-50 border border-success-200 rounded-xl">
          <Shield className="w-5 h-5 text-success-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-neutral-900">AWS Solutions Architect</p>
            <p className="text-xs text-neutral-500">Assessment Verified · Dec 2023</p>
          </div>
          <span className="ml-auto flex items-center gap-1 px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-semibold">
            <CheckCircle className="w-3 h-3" /> Verified
          </span>
        </div>
      </div>
    </div>
  );
}

function LanguagesTab() {
  const langs = [
    { language: 'English', proficiency: 'Native', level: 5 },
    { language: 'Mandarin Chinese', proficiency: 'Professional', level: 4 },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm space-y-4">
      <h3 className="text-base font-semibold text-neutral-900">Languages</h3>
      {langs.map((l) => (
        <div key={l.language} className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-neutral-900">{l.language}</p>
            <p className="text-xs text-neutral-500">{l.proficiency}</p>
          </div>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((dot) => (
              <div
                key={dot}
                className={`w-3 h-3 rounded-full ${dot <= l.level ? 'bg-primary-500' : 'bg-neutral-200'}`}
              />
            ))}
          </div>
        </div>
      ))}
      <button className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium mt-2">
        <Plus className="w-4 h-4" /> Add Language
      </button>
    </div>
  );
}

function CertificationsTab() {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-success-100 to-success-200 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-neutral-900">AWS Solutions Architect – Associate</h3>
              <p className="text-sm text-neutral-600">Amazon Web Services</p>
              <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Issued Dec 2023 · Expires Dec 2026
              </p>
              <span className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-semibold">
                <CheckCircle className="w-3 h-3" /> Assessment Verified
              </span>
            </div>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors shrink-0">
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        </div>
      </div>
      <button className="w-full border-2 border-dashed border-neutral-300 rounded-2xl p-6 text-neutral-400 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
        <Plus className="w-4 h-4" /> Add Certification
      </button>
    </div>
  );
}

function ResumeTab({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-neutral-900">Sarah_Chen_Resume_2024.pdf</h3>
            <p className="text-xs text-neutral-400 mt-0.5">Uploaded Jan 10, 2024 · 2 pages · 1.2 MB</p>
          </div>
          <div className="flex gap-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors">
              <Download className="w-3.5 h-3.5" /> Download
            </button>
          </div>
        </div>
        <div className="bg-neutral-50 rounded-xl h-64 flex items-center justify-center border border-neutral-200">
          <div className="text-center text-neutral-400">
            <Download className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Resume preview</p>
            <p className="text-xs mt-0.5">PDF document</p>
          </div>
        </div>
      </div>

      {/* AI Resume Intelligence CTA */}
      <div className="bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-ai-600" />
            <span className="text-sm font-semibold text-neutral-900">AI Resume Intelligence</span>
          </div>
          <p className="text-xs text-neutral-600">Score your resume, manage versions, and optimize it for specific roles.</p>
        </div>
        <button
          onClick={() => onNavigate('/candidate/resume')}
          className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-ai-600 text-white text-sm font-semibold rounded-xl hover:bg-ai-700 transition-colors"
        >
          Open <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function CareerPreferencesTab() {
  const prefs = [
    { label: 'Job Titles', value: 'Staff Engineer, Principal Engineer, Engineering Manager' },
    { label: 'Desired Salary', value: '$180,000 – $240,000 / year' },
    { label: 'Work Type', value: 'Remote or Hybrid' },
    { label: 'Employment Type', value: 'Full-time' },
    { label: 'Location', value: 'San Francisco Bay Area (open to remote)' },
    { label: 'Company Size', value: 'Series B to Public' },
    { label: 'Industries', value: 'FinTech, Developer Tools, B2B SaaS' },
    { label: 'Notice Period', value: '4 weeks' },
    { label: 'Open to Relocation', value: 'No' },
    { label: 'Visa Sponsorship Needed', value: 'No' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-neutral-900">Career Preferences</h3>
        <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 rounded-lg text-sm text-neutral-600 hover:bg-neutral-50 transition-colors">
          <Edit3 className="w-3.5 h-3.5" /> Edit
        </button>
      </div>
      <dl className="space-y-3">
        {prefs.map((p) => (
          <div key={p.label} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
            <dt className="text-xs font-semibold text-neutral-500 w-44 shrink-0">{p.label}</dt>
            <dd className="text-sm text-neutral-800">{p.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function AssessmentsTab() {
  const assessments = [
    { name: 'AWS Cloud Practitioner', date: 'Jan 12, 2024', score: 88, status: 'completed' },
    { name: 'Python Fundamentals', date: 'Dec 15, 2023', score: 94, status: 'completed' },
  ];

  return (
    <div className="space-y-4">
      {assessments.map((a) => (
        <div key={a.name} className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-neutral-900">{a.name}</h3>
              <p className="text-xs text-neutral-400 flex items-center gap-1 mt-1">
                <Clock className="w-3 h-3" /> Completed {a.date}
              </p>
            </div>
            <span className="px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-semibold">
              Completed
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
              <div
                className="h-2 bg-success-500 rounded-full"
                style={{ width: `${a.score}%` }}
              />
            </div>
            <span className="text-sm font-bold text-success-700">{a.score}%</span>
          </div>
          <button className="mt-3 text-sm text-primary-600 hover:text-primary-700 font-medium">
            View Certificate →
          </button>
        </div>
      ))}
    </div>
  );
}

function CareerActivityTab() {
  const activities = [
    { icon: '📄', label: 'Applied to Staff Engineer at Notion', time: '2 hours ago', type: 'application' },
    { icon: '👀', label: 'Your profile was viewed by a recruiter at Figma', time: '5 hours ago', type: 'view' },
    { icon: '✅', label: 'Completed AWS Cloud Practitioner Assessment (88%)', time: 'Jan 12', type: 'assessment' },
    { icon: '📝', label: 'Updated Career Preferences', time: 'Jan 10', type: 'edit' },
    { icon: '📄', label: 'Applied to Senior Software Engineer at Vercel', time: 'Jan 8', type: 'application' },
    { icon: '✅', label: 'Completed Python Fundamentals Assessment (94%)', time: 'Dec 15', type: 'assessment' },
    { icon: '🔔', label: 'Profile viewed 14 times this week', time: 'Dec 12', type: 'view' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
      <h3 className="text-base font-semibold text-neutral-900 mb-4">Career Activity</h3>
      <ol className="relative border-l border-neutral-200 space-y-6 ml-2">
        {activities.map((a, i) => (
          <li key={i} className="ml-4">
            <span className="absolute -left-2 flex items-center justify-center w-4 h-4 rounded-full bg-white ring-2 ring-neutral-200 text-xs">
              {a.icon}
            </span>
            <p className="text-sm text-neutral-700 font-medium">{a.label}</p>
            <p className="text-xs text-neutral-400 mt-0.5">{a.time}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CandidateProfile() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Overview');

  const renderTab = () => {
    switch (activeTab) {
      case 'Overview': return <OverviewTab />;
      case 'Experience': return <ExperienceTab />;
      case 'Education': return <EducationTab />;
      case 'Skills': return <SkillsTab />;
      case 'Languages': return <LanguagesTab />;
      case 'Certifications': return <CertificationsTab />;
      case 'Resume': return <ResumeTab onNavigate={navigate} />;
      case 'Career Preferences': return <CareerPreferencesTab />;
      case 'Assessments': return <AssessmentsTab />;
      case 'Career Activity': return <CareerActivityTab />;
      default: return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header Card */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Left: Avatar + Info */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shrink-0">
              <span className="text-2xl font-bold text-white">SC</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-neutral-900">Sarah Chen</h1>
              <p className="text-base text-neutral-600 mt-0.5">Senior Software Engineer</p>
              <p className="text-sm text-neutral-400 mt-1">
                San Francisco, CA · 7 years experience · Currently at Stripe
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-success-50 border border-success-200 rounded-full text-xs font-semibold text-success-700">
                <span className="w-1.5 h-1.5 rounded-full bg-success-500" />
                Open to Opportunities
              </div>
            </div>
          </div>

          {/* Right: Ring + Actions */}
          <div className="flex flex-col sm:flex-row items-center gap-6 shrink-0">
            <ProfileRing pct={87} />
            <div className="flex flex-col gap-2">
              <button
                onClick={() => navigate('/candidate/profile/edit')}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Edit3 className="w-4 h-4" /> Edit Profile
              </button>
              <button
                onClick={() => navigate('/candidate/resume')}
                className="flex items-center gap-2 px-4 py-2 border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                <FileText className="w-4 h-4" /> Resume Intelligence
              </button>
              <button
                onClick={() => navigate('/candidate/career-evidence')}
                className="flex items-center gap-2 px-4 py-2 border border-neutral-200 text-neutral-700 rounded-lg text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                <TrendingUp className="w-4 h-4" /> Career Evidence
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto">
        <div className="flex gap-1 bg-white border border-neutral-200 rounded-2xl p-1 w-fit min-w-full shadow-sm">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {renderTab()}
    </div>
  );
}
