import { useState } from "react";
import {
  TrendingUp,
  Sparkles,
  BookOpen,
  Globe,
  DollarSign,
  Trophy,
  Coffee,
} from "lucide-react";

const confettiPieces = [
  { color: "bg-primary-500", top: "8%", left: "10%", rotate: "rotate-12", size: "w-3 h-3" },
  { color: "bg-success-500", top: "12%", left: "25%", rotate: "-rotate-6", size: "w-2 h-2" },
  { color: "bg-warning-500", top: "5%", left: "45%", rotate: "rotate-45", size: "w-2.5 h-2.5" },
  { color: "bg-error-500", top: "10%", left: "65%", rotate: "-rotate-12", size: "w-3 h-3" },
  { color: "bg-ai-400", top: "7%", left: "80%", rotate: "rotate-6", size: "w-2 h-2" },
  { color: "bg-primary-300", top: "20%", left: "5%", rotate: "rotate-30", size: "w-2 h-2" },
  { color: "bg-success-400", top: "18%", left: "90%", rotate: "-rotate-30", size: "w-3 h-3" },
  { color: "bg-warning-400", top: "25%", left: "55%", rotate: "rotate-15", size: "w-2 h-2" },
  { color: "bg-ai-500", top: "30%", left: "15%", rotate: "-rotate-20", size: "w-2.5 h-2.5" },
  { color: "bg-primary-400", top: "28%", left: "75%", rotate: "rotate-10", size: "w-2 h-2" },
  { color: "bg-success-300", top: "15%", left: "35%", rotate: "-rotate-45", size: "w-2 h-2" },
  { color: "bg-error-400", top: "22%", left: "50%", rotate: "rotate-20", size: "w-1.5 h-1.5" },
];

const focusCards = [
  {
    icon: BookOpen,
    title: "Skill Development",
    description: "Continue building AWS and Kubernetes skills",
    cta: "View Learning Plan",
    color: "text-primary-600",
    bg: "bg-primary-50",
  },
  {
    icon: Globe,
    title: "Market Watch",
    description: "Tech market demand remains strong. 3 new trends this week.",
    cta: "View Intelligence",
    color: "text-ai-600",
    bg: "bg-ai-50",
  },
  {
    icon: TrendingUp,
    title: "Promotion Readiness",
    description: "You are 0% toward Senior Staff Engineer. Let's build your case.",
    cta: "Start Tracking",
    color: "text-success-600",
    bg: "bg-success-50",
  },
  {
    icon: DollarSign,
    title: "Salary Benchmark",
    description: "Your new salary is within market range. Benchmark in 6 months.",
    cta: "Set Reminder",
    color: "text-warning-600",
    bg: "bg-warning-50",
  },
];

export function CandidateGrowthMode() {
  const [mode, setMode] = useState<"celebration" | "growth">("celebration");

  if (mode === "celebration") {
    return (
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Celebration Card */}
        <div className="relative bg-gradient-to-br from-success-500 to-primary-600 rounded-3xl p-12 text-white text-center overflow-hidden">
          {/* Confetti */}
          {confettiPieces.map((piece, i) => (
            <div
              key={i}
              className={`absolute ${piece.size} ${piece.color} rounded-sm ${piece.rotate} opacity-80`}
              style={{ top: piece.top, left: piece.left }}
            />
          ))}

          {/* Trophy circle */}
          <div className="relative z-10 flex items-center justify-center mb-6">
            <div className="w-24 h-24 rounded-full bg-white bg-opacity-20 border-4 border-white border-opacity-40 flex items-center justify-center">
              <span className="text-5xl">★</span>
            </div>
          </div>

          <h1 className="relative z-10 text-4xl font-bold mb-2">
            Congratulations!
          </h1>
          <p className="relative z-10 text-2xl font-semibold mb-3">
            You got hired! 🎉
          </p>
          <p className="relative z-10 text-xl font-medium text-white text-opacity-90 mb-4">
            Senior Staff Engineer at Linear
          </p>
          <p className="relative z-10 text-white text-opacity-75 text-base">
            This is a huge milestone. Your Career Agent is proud of you.
          </p>
        </div>

        {/* Choice cards */}
        <div className="mt-8">
          <p className="text-center text-neutral-600 font-medium mb-5">
            What would you like to do next?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Growth Mode */}
            <div className="bg-white rounded-2xl border-2 border-primary-500 p-6 flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="text-base font-semibold text-neutral-900 mb-1">
                  Continue in Growth Mode
                </p>
                <p className="text-sm text-neutral-500 leading-relaxed">
                  Keep your career agent active. Focus on skill development,
                  market monitoring, and promotion readiness.
                </p>
              </div>
              <button
                onClick={() => setMode("growth")}
                className="mt-auto w-full px-4 py-2.5 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition-colors"
              >
                Continue in Growth Mode
              </button>
            </div>

            {/* Take a Break */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-6 flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center">
                <Coffee className="w-6 h-6 text-neutral-500" />
              </div>
              <div>
                <p className="text-base font-semibold text-neutral-900 mb-1">
                  Take a Break
                </p>
                <p className="text-sm text-neutral-500 leading-relaxed">
                  Pause your career agent. You can reactivate anytime.
                </p>
              </div>
              <button className="mt-auto w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-neutral-600 text-sm font-semibold hover:bg-neutral-50 transition-colors">
                Pause for Now
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Growth Mode dashboard
  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      {/* Header strip */}
      <div className="bg-gradient-to-r from-success-600 to-primary-600 rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white bg-opacity-20 text-white text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success-200" />
            </span>
            Growth Mode Active
          </span>
        </div>
        <h2 className="text-2xl font-bold mb-2">
          Welcome to your new role, Sarah 🌱
        </h2>
        <p className="text-white text-opacity-80 text-sm leading-relaxed">
          Your Career Agent has switched to Growth Mode — focused on helping
          you thrive and stay ahead.
        </p>
      </div>

      {/* Focus area cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {focusCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-col gap-3"
            >
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900 mb-1">
                  {card.title}
                </p>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {card.description}
                </p>
              </div>
              <button className="text-xs font-semibold text-primary-600 hover:text-primary-700 text-left">
                {card.cta} →
              </button>
            </div>
          );
        })}
      </div>

      {/* AI Growth Brief */}
      <div className="bg-ai-50 border border-ai-200 rounded-xl p-5 mt-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-ai-600" />
          <div>
            <p className="text-sm font-semibold text-ai-800">
              Your Career Agent
            </p>
            <p className="text-xs text-ai-500">6 months into your role</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ai-500 flex-shrink-0 mt-1.5" />
            <p className="text-sm text-ai-700">
              These capabilities are becoming more important in your field:{" "}
              <span className="font-medium">
                AI/ML Integration, Platform Engineering, Technical Leadership
              </span>
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-warning-500 flex-shrink-0 mt-1.5" />
            <p className="text-sm text-ai-700">
              Your TypeScript certification expires in{" "}
              <span className="font-medium text-warning-600">60 days</span>
            </p>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ai-500 flex-shrink-0 mt-1.5" />
            <p className="text-sm text-ai-700">
              Professionals with your experience are beginning to move into{" "}
              <span className="font-medium">Staff Engineer</span> roles
            </p>
          </div>
        </div>

        <button className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ai-500 text-white text-sm font-medium hover:bg-ai-600 transition-colors">
          <Sparkles className="w-4 h-4" />
          View Full Brief
        </button>
      </div>

      {/* Back link */}
      <div className="mt-6 text-center">
        <button
          onClick={() => setMode("celebration")}
          className="text-sm text-neutral-400 hover:text-neutral-600 underline underline-offset-2"
        >
          ← Back to celebration
        </button>
      </div>
    </div>
  );
}
