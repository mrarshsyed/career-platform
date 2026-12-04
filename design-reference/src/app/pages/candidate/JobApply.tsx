import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft, ArrowRight, CheckCircle, FileText, User, HelpCircle,
  Sparkles, ChevronDown, ChevronUp, Upload, Star, Zap, Building2,
  MapPin, DollarSign, Clock, Send, Briefcase,
} from 'lucide-react';

// ─── Mock job data ────────────────────────────────────────────────────────────

const JOB = {
  title: 'Staff Engineer',
  company: 'Linear',
  logo: 'LN',
  logoColor: '#5e6ad2',
  location: 'Remote (MENA)',
  salary: 'AED 42K – 52K / month',
  type: 'Full-time',
  match: 94,
};

// ─── Steps ────────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 'method',    label: 'Apply Method' },
  { id: 'resume',    label: 'Resume' },
  { id: 'questions', label: 'Questions' },
  { id: 'details',   label: 'Details' },
  { id: 'review',    label: 'Review' },
];

// ─── Shared components ────────────────────────────────────────────────────────

function StepBar({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={step.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                done ? 'bg-primary-600 text-white' :
                active ? 'bg-primary-600 text-white ring-4 ring-primary-100' :
                'bg-neutral-200 text-neutral-500'
              }`}>
                {done ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`mt-1.5 text-xs font-medium whitespace-nowrap ${active ? 'text-primary-700' : done ? 'text-neutral-600' : 'text-neutral-400'}`}>
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 ${i < current ? 'bg-primary-600' : 'bg-neutral-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function JobBanner() {
  return (
    <div className="flex items-center gap-4 p-4 bg-white border border-neutral-200 rounded-xl mb-6 shadow-sm">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
        style={{ backgroundColor: JOB.logoColor }}>
        {JOB.logo}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-neutral-900 text-sm">{JOB.title}</div>
        <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2 mt-0.5">
          <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{JOB.company}</span>
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{JOB.location}</span>
          <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{JOB.salary}</span>
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 bg-success-50 border border-success-100 rounded-full text-xs font-semibold text-success-700">
        <Star className="w-3 h-3" />
        {JOB.match}% Match
      </div>
    </div>
  );
}

// ─── Step 1: Method ───────────────────────────────────────────────────────────

const APPLY_METHODS = [
  {
    id: 'ai',
    icon: Sparkles,
    title: 'Apply with AI Assistant',
    desc: 'AI tailors your resume, drafts a cover letter, and fills answers using your profile — you review before submitting.',
    badge: 'Recommended · 94% match',
    badgeColor: 'bg-ai-50 text-ai-700 border-ai-200',
    border: 'border-primary-300 bg-primary-50/30',
  },
  {
    id: 'manual',
    icon: User,
    title: 'Apply Manually',
    desc: "Fill in the application yourself. You control every field and answer.",
    badge: 'Full control',
    badgeColor: 'bg-neutral-100 text-neutral-600 border-neutral-200',
    border: 'border-neutral-200 bg-white',
  },
  {
    id: 'quick',
    icon: Zap,
    title: 'Quick Apply',
    desc: 'Submit instantly using your saved profile and resume — no extra steps.',
    badge: '~30 seconds',
    badgeColor: 'bg-warning-50 text-warning-700 border-warning-200',
    border: 'border-neutral-200 bg-white',
  },
];

function StepMethod({ onNext, method, setMethod }: { onNext: () => void; method: string; setMethod: (v: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 mb-1">How would you like to apply?</h2>
        <p className="text-sm text-neutral-500">Choose how you want to submit this application.</p>
      </div>
      <div className="space-y-3">
        {APPLY_METHODS.map((m) => {
          const Icon = m.icon;
          const selected = method === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMethod(m.id)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${selected ? m.border + ' ring-1 ring-primary-400' : 'border-neutral-200 bg-white hover:border-neutral-300'}`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${selected ? 'bg-primary-100' : 'bg-neutral-100'}`}>
                  <Icon className={`w-5 h-5 ${selected ? 'text-primary-600' : 'text-neutral-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="font-semibold text-sm text-neutral-900">{m.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${m.badgeColor}`}>{m.badge}</span>
                  </div>
                  <p className="text-xs text-neutral-500 leading-relaxed">{m.desc}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 shrink-0 mt-0.5 flex items-center justify-center ${selected ? 'border-primary-600 bg-primary-600' : 'border-neutral-300'}`}>
                  {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="pt-2">
        <button onClick={onNext} disabled={!method} className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2">
          Continue <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Step 2: Resume ───────────────────────────────────────────────────────────

const RESUMES = [
  { id: 'r1', name: 'Sarah Chen — Staff Engineer Resume', updated: 'Updated 3 days ago', score: 88, recommended: true },
  { id: 'r2', name: 'Sarah Chen — General Resume', updated: 'Updated 2 months ago', score: 71, recommended: false },
];

function StepResume({ onNext, onBack, resume, setResume }: { onNext: () => void; onBack: () => void; resume: string; setResume: (v: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 mb-1">Select your resume</h2>
        <p className="text-sm text-neutral-500">Choose which resume to send with this application.</p>
      </div>

      <div className="space-y-3">
        {RESUMES.map((r) => {
          const selected = resume === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setResume(r.id)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${selected ? 'border-primary-400 bg-primary-50/30 ring-1 ring-primary-300' : 'border-neutral-200 bg-white hover:border-neutral-300'}`}
            >
              <div className="flex items-center gap-3">
                <FileText className={`w-8 h-8 shrink-0 ${selected ? 'text-primary-600' : 'text-neutral-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-neutral-900 truncate">{r.name}</span>
                    {r.recommended && (
                      <span className="text-xs px-2 py-0.5 bg-success-50 text-success-700 border border-success-100 rounded-full font-medium shrink-0">Recommended</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-neutral-400">{r.updated}</span>
                    <span className="text-xs text-neutral-600 font-medium">ATS Score: <span className={r.score >= 80 ? 'text-success-600' : 'text-warning-600'}>{r.score}/100</span></span>
                  </div>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${selected ? 'border-primary-600 bg-primary-600' : 'border-neutral-300'}`}>
                  {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
              </div>
            </button>
          );
        })}

        <button className="w-full p-4 rounded-xl border-2 border-dashed border-neutral-300 hover:border-primary-300 hover:bg-primary-50/20 text-sm text-neutral-500 hover:text-primary-600 font-medium transition-all flex items-center justify-center gap-2">
          <Upload className="w-4 h-4" /> Upload a new resume
        </button>
      </div>

      <div className="bg-ai-50 border border-ai-200 rounded-xl p-4 flex items-start gap-3">
        <Sparkles className="w-4 h-4 text-ai-600 shrink-0 mt-0.5" />
        <div className="text-xs text-ai-700 leading-relaxed">
          <span className="font-semibold">AI suggestion:</span> Your Staff Engineer resume scores 88/100 for this role. Highlighting your TypeScript depth could push it to 93/100.
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-neutral-300 text-neutral-700 font-medium text-sm hover:bg-neutral-50 transition-all flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={onNext} disabled={!resume} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2">
          Continue <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Step 3: Questions ────────────────────────────────────────────────────────

type Answers = Record<string, string>;

const SCREENING_QUESTIONS = [
  {
    id: 'q1',
    question: 'How many years of experience do you have with TypeScript?',
    type: 'select',
    options: ['Less than 1 year', '1–2 years', '3–5 years', '5+ years'],
  },
  {
    id: 'q2',
    question: 'Are you legally authorized to work in the UAE or remotely for a UAE-based company?',
    type: 'select',
    options: ['Yes', 'No', 'Requires sponsorship'],
  },
  {
    id: 'q3',
    question: 'What is your notice period at your current role?',
    type: 'select',
    options: ['Immediately available', '2 weeks', '1 month', '2 months', '3+ months'],
  },
  {
    id: 'q4',
    question: 'Why are you interested in this role at Linear?',
    type: 'textarea',
  },
  {
    id: 'q5',
    question: 'Describe a large-scale system you designed from scratch.',
    type: 'textarea',
  },
];

function StepQuestions({ onNext, onBack, answers, setAnswers }: {
  onNext: () => void;
  onBack: () => void;
  answers: Answers;
  setAnswers: (v: Answers) => void;
}) {
  const [aiExpanded, setAiExpanded] = useState<Record<string, boolean>>({});

  const AI_SUGGESTIONS: Record<string, string> = {
    q4: "I'm drawn to Linear because of its product philosophy around speed and simplicity. As someone who's built developer tooling at scale, I deeply appreciate how Linear thinks about the developer experience — it aligns closely with my own engineering values.",
    q5: "At Stripe, I led the redesign of our payment routing infrastructure — a system processing 2M+ transactions/day. I moved from a monolithic approach to a distributed event-driven architecture using Kafka and Go, reducing p99 latency by 60% and improving fault isolation.",
  };

  const allAnswered = SCREENING_QUESTIONS.every((q) => answers[q.id]?.trim());

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 mb-1">Screening questions</h2>
        <p className="text-sm text-neutral-500">{SCREENING_QUESTIONS.length} questions from {JOB.company} — required to complete your application.</p>
      </div>

      <div className="space-y-4">
        {SCREENING_QUESTIONS.map((q, idx) => (
          <div key={q.id} className="bg-white border border-neutral-200 rounded-xl p-4">
            <label className="block text-sm font-semibold text-neutral-900 mb-2">
              <span className="text-primary-600 mr-1.5">{idx + 1}.</span>{q.question}
            </label>

            {q.type === 'select' ? (
              <select
                value={answers[q.id] || ''}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900 bg-white appearance-none"
              >
                <option value="">Select an answer…</option>
                {q.options?.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            ) : (
              <div>
                <textarea
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  rows={4}
                  placeholder="Type your answer here…"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900 resize-none placeholder-neutral-400"
                />
                {AI_SUGGESTIONS[q.id] && (
                  <div className="mt-2">
                    <button
                      onClick={() => setAiExpanded({ ...aiExpanded, [q.id]: !aiExpanded[q.id] })}
                      className="flex items-center gap-1.5 text-xs text-ai-600 font-medium hover:text-ai-700 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      AI suggestion
                      {aiExpanded[q.id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                    {aiExpanded[q.id] && (
                      <div className="mt-2 p-3 bg-ai-50 border border-ai-200 rounded-lg text-xs text-ai-800 leading-relaxed">
                        <p>{AI_SUGGESTIONS[q.id]}</p>
                        <button
                          onClick={() => setAnswers({ ...answers, [q.id]: AI_SUGGESTIONS[q.id] })}
                          className="mt-2 text-xs font-semibold text-ai-700 hover:text-ai-900 underline underline-offset-2"
                        >
                          Use this answer
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-neutral-300 text-neutral-700 font-medium text-sm hover:bg-neutral-50 transition-all flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={onNext} disabled={!allAnswered} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2">
          Continue <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Step 4: Additional details ───────────────────────────────────────────────

type Details = { salary: string; availability: string; coverLetter: string; linkedin: string };

function StepDetails({ onNext, onBack, details, setDetails }: {
  onNext: () => void;
  onBack: () => void;
  details: Details;
  setDetails: (v: Details) => void;
}) {
  function update(key: keyof Details, val: string) {
    setDetails({ ...details, [key]: val });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 mb-1">Additional details</h2>
        <p className="text-sm text-neutral-500">A few more things to complete your application.</p>
      </div>

      <div className="space-y-4">
        {/* Salary */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <label className="block text-sm font-semibold text-neutral-900 mb-2 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-neutral-400" /> Salary expectation (AED/month)
          </label>
          <input
            type="text"
            value={details.salary}
            onChange={(e) => update('salary', e.target.value)}
            placeholder="e.g. AED 45,000"
            className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900"
          />
          <p className="text-xs text-neutral-400 mt-1.5">Market range for this role: AED 42K – 52K</p>
        </div>

        {/* Availability */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <label className="block text-sm font-semibold text-neutral-900 mb-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-neutral-400" /> Availability to start
          </label>
          <select
            value={details.availability}
            onChange={(e) => update('availability', e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900 bg-white"
          >
            <option value="">Select availability…</option>
            <option>Immediately</option>
            <option>2 weeks notice</option>
            <option>1 month notice</option>
            <option>2 months notice</option>
            <option>3+ months notice</option>
          </select>
        </div>

        {/* Cover letter */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-neutral-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-neutral-400" /> Cover letter <span className="text-neutral-400 font-normal">(optional)</span>
            </label>
            <button
              onClick={() => update('coverLetter', `Dear ${JOB.company} Team,\n\nI'm excited to apply for the ${JOB.title} position at ${JOB.company}. With 7 years of experience building high-scale systems and a deep passion for developer tooling, I believe I can make an immediate impact on your engineering organization.\n\nMy TypeScript and React expertise, combined with my track record of shipping production systems at Stripe, aligns well with what you're looking for. I'm particularly drawn to Linear's philosophy around speed and product clarity.\n\nI'd love the opportunity to discuss how my background can contribute to your team's goals.\n\nBest regards,\nSarah Chen`)}
              className="flex items-center gap-1.5 text-xs text-ai-600 font-medium hover:text-ai-700"
            >
              <Sparkles className="w-3.5 h-3.5" /> Draft with AI
            </button>
          </div>
          <textarea
            value={details.coverLetter}
            onChange={(e) => update('coverLetter', e.target.value)}
            rows={6}
            placeholder="Write a cover letter, or use AI to draft one for you…"
            className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900 resize-none placeholder-neutral-400"
          />
        </div>

        {/* LinkedIn */}
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <label className="block text-sm font-semibold text-neutral-900 mb-2">LinkedIn profile URL <span className="text-neutral-400 font-normal">(optional)</span></label>
          <input
            type="url"
            value={details.linkedin}
            onChange={(e) => update('linkedin', e.target.value)}
            placeholder="https://linkedin.com/in/yourname"
            className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none text-sm text-neutral-900"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onBack} className="flex-1 py-3 rounded-xl border border-neutral-300 text-neutral-700 font-medium text-sm hover:bg-neutral-50 transition-all flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={onNext} className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2">
          Review <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Step 5: Review ───────────────────────────────────────────────────────────

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-neutral-100 last:border-0">
      <span className="text-xs text-neutral-500 font-medium w-32 shrink-0">{label}</span>
      <span className="text-sm text-neutral-800 text-right">{value || '—'}</span>
    </div>
  );
}

function StepReview({ onSubmit, onBack, method, resume, answers, details }: {
  onSubmit: () => void;
  onBack: () => void;
  method: string;
  resume: string;
  answers: Answers;
  details: Details;
}) {
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit() {
    setSubmitting(true);
    setTimeout(() => { setSubmitting(false); onSubmit(); }, 1800);
  }

  const methodLabel = APPLY_METHODS.find((m) => m.id === method)?.title ?? method;
  const resumeLabel = RESUMES.find((r) => r.id === resume)?.name ?? 'Custom resume';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 mb-1">Review your application</h2>
        <p className="text-sm text-neutral-500">Check everything before you submit.</p>
      </div>

      <div className="space-y-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Application method</h3>
          <ReviewRow label="Method" value={methodLabel} />
          <ReviewRow label="Resume" value={resumeLabel} />
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Screening answers</h3>
          {SCREENING_QUESTIONS.map((q) => (
            <ReviewRow key={q.id} label={q.question.slice(0, 36) + '…'} value={answers[q.id] || '—'} />
          ))}
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Additional details</h3>
          <ReviewRow label="Salary expectation" value={details.salary} />
          <ReviewRow label="Availability" value={details.availability} />
          <ReviewRow label="Cover letter" value={details.coverLetter ? 'Included ✓' : 'Not included'} />
          <ReviewRow label="LinkedIn" value={details.linkedin || 'Not provided'} />
        </div>

        <div className="bg-success-50 border border-success-100 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-success-600 shrink-0 mt-0.5" />
          <div className="text-sm text-success-700">
            <span className="font-semibold">Ready to submit.</span> Your application looks complete. After submitting, you can track its status in Applications.
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onBack} disabled={submitting} className="flex-1 py-3 rounded-xl border border-neutral-300 text-neutral-700 font-medium text-sm hover:bg-neutral-50 disabled:opacity-40 transition-all flex items-center justify-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={handleSubmit} disabled={submitting} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-secondary-600 hover:from-primary-700 hover:to-secondary-700 disabled:opacity-60 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-primary-500/20">
          {submitting ? (
            <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</>
          ) : (
            <><Send className="w-4 h-4" /> Submit Application</>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Success screen ───────────────────────────────────────────────────────────

function SuccessScreen() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center text-center gap-6 py-6">
      <div className="relative">
        <div className="w-24 h-24 rounded-full bg-success-100 flex items-center justify-center">
          <CheckCircle className="w-12 h-12 text-success-600" />
        </div>
        <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-ai-500 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">Application Submitted!</h2>
        <p className="text-neutral-500 text-sm leading-relaxed max-w-xs mx-auto">
          Your application for <span className="font-semibold text-neutral-800">{JOB.title}</span> at <span className="font-semibold text-neutral-800">{JOB.company}</span> has been sent successfully.
        </p>
      </div>

      <div className="w-full bg-white border border-neutral-200 rounded-2xl p-5 text-left space-y-3">
        <h3 className="text-sm font-bold text-neutral-900">What happens next?</h3>
        {[
          { icon: Clock,     text: 'Linear typically responds within 3–5 business days.' },
          { icon: HelpCircle, text: 'You may receive a coding challenge or take-home task.' },
          { icon: Briefcase, text: 'Track your application status in the Applications tab.' },
          { icon: Sparkles,  text: 'AI is monitoring this application and will alert you to any updates.' },
        ].map(({ icon: Icon, text }, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5 text-neutral-500" />
            </div>
            <p className="text-sm text-neutral-600 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 w-full">
        <button
          onClick={() => navigate('/candidate/applications')}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition-all"
        >
          View in Applications
        </button>
        <button
          onClick={() => navigate('/candidate/opportunities')}
          className="w-full py-3 rounded-xl border border-neutral-300 text-neutral-700 font-medium text-sm hover:bg-neutral-50 transition-all"
        >
          Browse More Jobs
        </button>
      </div>
    </div>
  );
}

// ─── Root export ──────────────────────────────────────────────────────────────

export function CandidateJobApply() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const [method, setMethod] = useState('ai');
  const [resume, setResume] = useState('r1');
  const [answers, setAnswers] = useState<Answers>({
    q1: '5+ years',
    q2: 'Yes',
    q3: '1 month',
    q4: '',
    q5: '',
  });
  const [details, setDetails] = useState<Details>({
    salary: 'AED 46,000',
    availability: '1 month notice',
    coverLetter: '',
    linkedin: 'https://linkedin.com/in/sarahchen',
  });

  if (submitted) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4">
        <div className="w-full max-w-lg">
          <SuccessScreen />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => step === 0 ? navigate(-1) : setStep(step - 1)}
            className="w-9 h-9 rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-500 hover:bg-neutral-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-neutral-900">Apply for Job</h1>
            <p className="text-xs text-neutral-400">Step {step + 1} of {STEPS.length}</p>
          </div>
        </div>

        <JobBanner />
        <StepBar current={step} />

        {step === 0 && <StepMethod onNext={() => setStep(1)} method={method} setMethod={setMethod} />}
        {step === 1 && <StepResume onNext={() => setStep(2)} onBack={() => setStep(0)} resume={resume} setResume={setResume} />}
        {step === 2 && <StepQuestions onNext={() => setStep(3)} onBack={() => setStep(1)} answers={answers} setAnswers={setAnswers} />}
        {step === 3 && <StepDetails onNext={() => setStep(4)} onBack={() => setStep(2)} details={details} setDetails={setDetails} />}
        {step === 4 && <StepReview onSubmit={() => setSubmitted(true)} onBack={() => setStep(3)} method={method} resume={resume} answers={answers} details={details} />}
      </div>
    </div>
  );
}
