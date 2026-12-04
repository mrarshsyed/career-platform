import { useState } from "react";
import {
  Shield,
  Sparkles,
  Upload,
  Edit,
  ChevronRight,
  ArrowLeft,
  AlertTriangle,
  Lightbulb,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  FileText,
} from "lucide-react";

type Step = "entry" | "form" | "results";

const CURRENCIES = ["AED", "USD", "GBP"];
const NOTICE_PERIODS = ["1 week", "2 weeks", "1 month", "3 months"];
const PROBATION_PERIODS = ["None", "1 month", "3 months", "6 months"];
const CAREER_LEVELS = [
  "Junior",
  "Mid",
  "Senior",
  "Lead",
  "Manager",
  "Director",
  "VP",
  "C-Level",
];
const BENEFITS = [
  "Health Insurance",
  "Annual Leave 30 days",
  "Learning Budget",
  "Stock/ESOP",
  "Housing Allowance",
  "Transport Allowance",
];
const WORK_ARRANGEMENTS = ["Remote", "Hybrid", "Onsite"];

const SCORE_BARS = [
  { label: "Compensation Competitiveness", value: 82 },
  { label: "Benefits Package", value: 74 },
  { label: "Career Growth Potential", value: 85 },
  { label: "Work Arrangement", value: 90 },
  { label: "Job Security Indicators", value: 71 },
];

const GROWTH_SIGNALS = [
  {
    type: "positive",
    text: "Linear is a high-growth Series B company with strong engineering culture",
  },
  {
    type: "positive",
    text: "Staff Engineer track offers clear path to Principal and Engineering Director",
  },
  { type: "neutral", text: "Company headcount growing 40% YoY — expansion phase" },
];

const CONCERNS = [
  "Notice period 3 months is above market average (1–2 months)",
  "No equity/ESOP mentioned in the offer letter",
];

const NEGOTIATION_TIPS = [
  "Consider negotiating notice period down to 1–2 months",
  "Request ESOP or equity grant — standard for this company level",
  "Ask about learning budget — market standard AED 10,000–15,000/year",
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Enter Offer",
    desc: "Upload your offer letter or enter details manually",
  },
  {
    step: "2",
    title: "AI Analyzes",
    desc: "Our AI benchmarks your offer against market data",
  },
  {
    step: "3",
    title: "Get Insights & Negotiation Tips",
    desc: "Receive actionable advice to maximize your offer",
  },
];

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-neutral-700">{label}</span>
        <span className="font-semibold text-neutral-900">{value}%</span>
      </div>
      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-700"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function EntryState({ onManual }: { onManual: () => void }) {
  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-2xl p-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-2 bg-primary-100 rounded-xl">
            <Shield className="w-7 h-7 text-primary-600" />
          </div>
          <div className="p-2 bg-ai-100 rounded-xl">
            <Sparkles className="w-7 h-7 text-ai-600" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-neutral-900 mb-3">AI Offer Analyzer</h1>
        <p className="text-neutral-600 max-w-xl mx-auto text-base leading-relaxed mb-8">
          Upload your offer letter or enter offer details manually. AI will analyze
          competitiveness, flag concerns, and suggest negotiation strategies.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
          {/* Upload card */}
          <button className="group flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-primary-300 bg-white hover:border-primary-500 hover:bg-primary-50 transition-all">
            <div className="p-3 bg-primary-50 group-hover:bg-primary-100 rounded-xl transition-colors">
              <Upload className="w-6 h-6 text-primary-600" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-neutral-900 text-sm">Upload Offer Letter</p>
              <p className="text-xs text-neutral-500 mt-1">PDF, DOCX accepted</p>
            </div>
          </button>

          {/* Enter manually card */}
          <button
            onClick={onManual}
            className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-primary-500 bg-primary-500 hover:bg-primary-600 transition-all"
          >
            <div className="p-3 bg-primary-400 rounded-xl">
              <Edit className="w-6 h-6 text-white" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-white text-sm">Enter Manually</p>
              <p className="text-xs text-primary-100 mt-1">Fill in offer details</p>
            </div>
          </button>
        </div>
      </div>

      {/* How it works */}
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 mb-5 text-center">
          How it works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {HOW_IT_WORKS.map((item, i) => (
            <div key={i} className="flex items-start gap-4">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center">
                <span className="text-primary-700 font-bold text-sm">{item.step}</span>
              </div>
              <div>
                <p className="font-semibold text-neutral-900 text-sm">{item.title}</p>
                <p className="text-neutral-500 text-xs mt-0.5 leading-relaxed">{item.desc}</p>
              </div>
              {i < HOW_IT_WORKS.length - 1 && (
                <ChevronRight className="w-4 h-4 text-neutral-300 flex-shrink-0 mt-2.5 hidden sm:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FormState({ onBack, onAnalyze }: { onBack: () => void; onAnalyze: () => void }) {
  const [currency, setCurrency] = useState("AED");
  const [arrangement, setArrangement] = useState("Hybrid");
  const [benefits, setBenefits] = useState(["Health Insurance"]);

  function toggleBenefit(b: string) {
    setBenefits((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  }

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-6">
        <h2 className="text-xl font-bold text-neutral-900">Enter Your Offer Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Company Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">
              Company Name
            </label>
            <input
              type="text"
              placeholder="e.g. Linear"
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition"
            />
          </div>

          {/* Job Title */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">Job Title</label>
            <input
              type="text"
              placeholder="e.g. Staff Engineer"
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition"
            />
          </div>

          {/* Base Salary */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">Base Salary</label>
            <div className="flex gap-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-300 bg-neutral-50"
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                placeholder="47000"
                className="flex-1 px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition"
              />
            </div>
          </div>

          {/* Bonus */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">
              Bonus (% or fixed amount)
            </label>
            <input
              type="text"
              placeholder="e.g. 15% or AED 20,000"
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition"
            />
          </div>

          {/* Notice Period */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">
              Notice Period
            </label>
            <select className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white">
              {NOTICE_PERIODS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Probation Period */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">
              Probation Period
            </label>
            <select className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white">
              {PROBATION_PERIODS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Career Level */}
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-sm font-medium text-neutral-700">
              Career Level
            </label>
            <select className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white">
              {CAREER_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Work Arrangement */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-neutral-700">
            Work Arrangement
          </label>
          <div className="flex gap-3 flex-wrap">
            {WORK_ARRANGEMENTS.map((w) => (
              <label key={w} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="arrangement"
                  value={w}
                  checked={arrangement === w}
                  onChange={() => setArrangement(w)}
                  className="accent-primary-600 w-4 h-4"
                />
                <span className="text-sm text-neutral-700">{w}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Benefits */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-neutral-700">Benefits</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BENEFITS.map((b) => (
              <label key={b} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={benefits.includes(b)}
                  onChange={() => toggleBenefit(b)}
                  className="accent-primary-600 w-4 h-4 rounded"
                />
                <span className="text-sm text-neutral-700">{b}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={onAnalyze}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition-colors"
        >
          Analyze My Offer
        </button>
      </div>
    </div>
  );
}

function GrowthSignalIcon({ type }: { type: string }) {
  if (type === "positive")
    return <TrendingUp className="w-4 h-4 text-success-600 flex-shrink-0 mt-0.5" />;
  if (type === "negative")
    return <TrendingDown className="w-4 h-4 text-error-600 flex-shrink-0 mt-0.5" />;
  return <Minus className="w-4 h-4 text-neutral-400 flex-shrink-0 mt-0.5" />;
}

function ResultsState({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to form
      </button>

      {/* Offer Strength */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm text-neutral-500 mb-1">Offer Strength — Staff Engineer at Linear</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-primary-600">78</span>
              <span className="text-xl font-semibold text-neutral-400">/100</span>
              <span className="text-lg font-semibold text-primary-700 ml-1">Good Offer</span>
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-primary-50 border border-primary-200 rounded-xl">
            <Shield className="w-5 h-5 text-primary-600" />
            <span className="text-sm font-medium text-primary-700">AED 47,000/month</span>
          </div>
        </div>

        <div className="space-y-3">
          {SCORE_BARS.map((bar) => (
            <ScoreBar key={bar.label} label={bar.label} value={bar.value} />
          ))}
        </div>
      </div>

      {/* Compensation Analysis */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <h3 className="font-bold text-neutral-900 text-base">Compensation Analysis</h3>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 p-4 bg-primary-50 rounded-xl text-center">
            <p className="text-2xl font-extrabold text-primary-700">AED 47,000</p>
            <p className="text-xs text-primary-500 mt-0.5">Your offer / month</p>
          </div>
          <div className="hidden sm:flex items-center text-neutral-300 text-lg">vs</div>
          <div className="flex-1 p-4 bg-neutral-50 rounded-xl text-center">
            <p className="text-2xl font-extrabold text-neutral-700">AED 42k–55k</p>
            <p className="text-xs text-neutral-500 mt-0.5">Market range / month</p>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 bg-success-50 border border-success-200 rounded-lg">
          <TrendingUp className="w-4 h-4 text-success-600 flex-shrink-0" />
          <p className="text-sm text-success-800 font-medium">
            Above median — competitive offer
          </p>
        </div>

        <div className="flex items-center gap-2 p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
          <FileText className="w-4 h-4 text-neutral-500 flex-shrink-0" />
          <p className="text-sm text-neutral-700">
            <span className="font-medium">Bonus:</span> 15% annual — aligned with market
          </p>
        </div>
      </div>

      {/* Career Growth Potential */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
        <h3 className="font-bold text-neutral-900 text-base">Career Growth Potential</h3>
        <div className="space-y-2.5">
          {GROWTH_SIGNALS.map((signal, i) => (
            <div key={i} className="flex items-start gap-3">
              <GrowthSignalIcon type={signal.type} />
              <p className="text-sm text-neutral-700 leading-relaxed">{signal.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Potential Concerns */}
      <div className="bg-warning-50 border border-warning-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-bold text-warning-900 text-base flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warning-600" />
          Potential Concerns
        </h3>
        <ul className="space-y-2">
          {CONCERNS.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-warning-800">
              <AlertTriangle className="w-4 h-4 text-warning-500 flex-shrink-0 mt-0.5" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      {/* Negotiation Suggestions */}
      <div className="bg-success-50 border border-success-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-success-900 text-base flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-success-600" />
          Negotiation Suggestions
        </h3>
        <ul className="space-y-2">
          {NEGOTIATION_TIPS.map((tip, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-success-800">
              <Lightbulb className="w-4 h-4 text-success-500 flex-shrink-0 mt-0.5" />
              {tip}
            </li>
          ))}
        </ul>

        <div className="mt-3 p-4 bg-white border border-success-200 rounded-xl">
          <p className="text-xs font-semibold text-success-700 uppercase tracking-wide mb-1">
            Suggested Negotiation Range
          </p>
          <p className="text-base font-bold text-success-900">
            AED 50,000–53,000/month is a reasonable counter
          </p>
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button className="flex-1 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition-colors">
          Prepare Negotiation Script
        </button>
        <button className="flex-1 py-3 rounded-xl border border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2">
          <Download className="w-4 h-4" />
          Download Report
        </button>
      </div>
    </div>
  );
}

export function CandidateOfferAnalyzer() {
  const [step, setStep] = useState<Step>("entry");

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {step === "entry" && <EntryState onManual={() => setStep("form")} />}
      {step === "form" && (
        <FormState onBack={() => setStep("entry")} onAnalyze={() => setStep("results")} />
      )}
      {step === "results" && <ResultsState onBack={() => setStep("form")} />}
    </div>
  );
}
