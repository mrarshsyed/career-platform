import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Sparkles, Send, Plus } from 'lucide-react';

// ---- Types ----
interface Message {
  role: 'user' | 'ai';
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  time: string;
  messages: Message[];
}

// ---- Data ----
const CONVERSATIONS: Conversation[] = [
  {
    id: 'job-match',
    title: 'Job Match Analysis',
    time: 'Today',
    messages: [
      {
        role: 'user',
        content: 'Which jobs fit me best right now?',
      },
      {
        role: 'ai',
        content: `Great question! Based on your profile — 7 years of experience, strong TypeScript/React/Python skills, and your current role at Stripe — here are the **top 3 matches** I found:

**1. Staff Engineer at Notion** — 94% match
Your distributed systems background and developer tooling experience align perfectly. They're building collaborative infrastructure very similar to what you've worked on at Stripe. Missing: Terraform (their infra stack).

**2. Principal Software Engineer at Vercel** — 91% match
Strong fit on frontend platform engineering and TypeScript expertise. Your experience scaling services to millions of users is exactly what they need. Salary range: $200k–$240k.

**3. Senior Software Engineer at Linear** — 89% match
Interestingly, you've actually worked here before! Your experience and the familiarity with their tech stack give you a unique edge. They're hiring for a platform role.

**Key gaps to close before applying:**
- Terraform knowledge (mentioned in 2 of 3 JDs)
- System Design at "Principal" level (one assessment away!)

Want me to show you more opportunities or help you tailor your resume for any of these roles?`,
      },
      {
        role: 'user',
        content: 'What skill should I learn next?',
      },
      {
        role: 'ai',
        content: `Based on your profile analysis and current market data, I strongly recommend **Terraform** as your next skill to learn.

Here's why:

**Market Demand**
Terraform appears in 68% of senior/staff engineering job descriptions in your target companies. It's the #1 most-requested tool you're currently missing.

**Your Profile Gap**
Your AWS Advanced certification shows cloud proficiency, but IaC (Infrastructure as Code) skills are the natural next step. Terraform directly complements your Kubernetes and Docker expertise.

**Learning Estimate**
With your DevOps background, you can reach a productive intermediate level in **2–3 weeks** of focused study (about 1–2 hours/day). HashiCorp's official track and a personal project deploying something to AWS would get you there.

**Career Impact**
Adding Terraform could increase your Staff Engineer match rate from 62% to an estimated **78%** readiness — that's the single highest-leverage skill for your next role.

**Recommended resources:**
- HashiCorp Learn (free, official)
- "Terraform: Up & Running" by Yevgeniy Brikman
- Build a side project: deploy your personal site on AWS with Terraform

Want me to create a personalized 3-week learning plan for Terraform?`,
      },
    ],
  },
  {
    id: 'resume',
    title: 'Resume Improvement Tips',
    time: 'Yesterday',
    messages: [
      { role: 'user', content: 'How can I improve my resume?' },
      {
        role: 'ai',
        content: `Here are the top improvements I'd suggest for your resume based on your profile and the roles you're targeting...`,
      },
    ],
  },
  {
    id: 'interview',
    title: 'Interview Preparation',
    time: 'Jan 15',
    messages: [
      { role: 'user', content: 'How should I prepare for a Staff Engineer interview?' },
      {
        role: 'ai',
        content: `Staff Engineer interviews typically have 4 main components. Here's how to prepare for each one...`,
      },
    ],
  },
  {
    id: 'skill-gap',
    title: 'Skill Gap Review',
    time: 'Jan 10',
    messages: [
      { role: 'user', content: 'What are my biggest skill gaps?' },
      {
        role: 'ai',
        content: `Based on your target roles and current profile, here are your top skill gaps ranked by career impact...`,
      },
    ],
  },
];

const QUICK_PROMPTS = [
  'What should I improve?',
  'Which jobs fit me best?',
  'What skill should I learn next?',
  'How competitive is my profile?',
  'How should I prepare for interviews?',
  "What's my salary potential?",
];

const AI_MOCK_RESPONSES: Record<string, string> = {
  "What should I improve?": `Based on your profile analysis, here are the **top 3 things** to focus on:

**1. Add Terraform to your skill set** (Highest impact)
It's missing from your profile but appears in 68% of Staff Engineer job descriptions. With your AWS background, you'd pick it up fast.

**2. Complete the System Design assessment**
Your System Design skill is listed as "Advanced" but unverified. A verified score would boost your profile strength from 87% to an estimated 93%.

**3. Fill in Career Preferences**
Your career preferences section is incomplete. Recruiters filter on this — completing it could increase your inbound opportunities by 2×.

Shall I help you with any of these?`,

  "Which jobs fit me best?": `Based on your profile — 7 years experience, TypeScript/React/Python expertise, Stripe background — here are your **top matches right now**:

1. **Staff Engineer at Notion** — 94% match · $200k–$240k
2. **Principal SWE at Vercel** — 91% match · $195k–$235k
3. **Senior Engineer at Linear** — 89% match · $180k–$220k

All three highly value your distributed systems and developer tooling experience. Want me to open the Opportunities page filtered to these?`,

  "What skill should I learn next?": `My top recommendation: **Terraform**.

It's the single highest-leverage skill for your career goals:
- Appears in 68% of target job descriptions
- Complements your existing AWS + Kubernetes skills
- ~2–3 weeks to productive proficiency with your background
- Would raise your Staff Engineer readiness from 62% → ~78%

Would you like a personalized 3-week learning plan?`,

  "How competitive is my profile?": `Your overall **Career Strength score is 72/100** — which puts you in the **top 30%** of candidates with your experience level.

**Strengths:**
- Experience (85%) — 7 years is above average for the roles you're targeting
- Profile Quality (87%) — near-complete, well-structured profile
- Market Fit (82%) — strong alignment with current demand

**Areas to improve:**
- Market Demand (65%) — Terraform/IaC gap is holding this back
- Career Progression (60%) — consider completing the System Design assessment
- Leadership signal (55%) — add measurable team impact to your experience descriptions

You're well-positioned for senior IC roles right now.`,

  "How should I prepare for interviews?": `For your target roles (Staff Engineer / Principal SWE), here's a focused prep plan:

**System Design (most important)**
Practice designing: URL shorteners, message queues, real-time collaborative tools. Use the "drive the conversation" approach — state assumptions, draw components, then optimize. ~3 sessions/week.

**Coding**
LeetCode Medium/Hard (Trees, Graphs, DP). Your TypeScript skills are strong — lean on that.

**Leadership & Behavioral**
Prepare STAR stories for: leading without authority, mentoring engineers, navigating ambiguity, handling production incidents.

**Technical Deep-Dive**
Be ready to go deep on your Stripe work: system architecture, scaling decisions, tradeoffs made.

Want me to generate 5 mock interview questions tailored to your background?`,

  "What's my salary potential?": `Based on your profile and current market data:

**Current estimated range: $160k – $200k**
(Senior SWE with 7 years, SF Bay Area, Stripe experience)

**Target range after next promotion: $200k – $280k**
(Staff/Principal Engineer with Terraform + leadership verification)

**Key levers to increase your range:**
1. Verify skills (assessment-verified skills command 8–12% premium)
2. Add Terraform to profile (IaC skills +$15–25k at staff level)
3. Target FinTech or DevTools companies (20–30% above market median)

Salary Intelligence module with live market data is coming soon — I'll notify you when it launches!`,
};

function getAIMockResponse(prompt: string): string {
  const key = Object.keys(AI_MOCK_RESPONSES).find(
    (k) => k.toLowerCase() === prompt.toLowerCase()
  );
  if (key) return AI_MOCK_RESPONSES[key];

  return `That's a great question about your career! Based on your profile as a Senior Software Engineer at Stripe with 7 years of experience, here's my analysis:

Your strong TypeScript, Python, and AWS background gives you a competitive edge in the current market. I'd recommend focusing on closing the Terraform gap as your highest-priority action — it would unlock more Staff Engineer opportunities.

Is there a specific aspect of this you'd like me to dig deeper into?`;
}

// ---- Message Bubble ----
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[70%] bg-primary-600 text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  // Render simple markdown-like bold formatting
  const formatContent = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex gap-3 items-start">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ai-400 to-primary-500 flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles className="w-4 h-4 text-white" />
      </div>
      <div className="max-w-[75%] bg-white border border-neutral-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap">
          {formatContent(message.content)}
        </div>
      </div>
    </div>
  );
}

// ---- Typing Indicator ----
function TypingIndicator() {
  return (
    <div className="flex gap-3 items-start">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ai-400 to-primary-500 flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4 text-white" />
      </div>
      <div className="bg-white border border-neutral-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div className="flex gap-1 items-center h-4">
          <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

// ---- Welcome Screen ----
function WelcomeScreen({ onPrompt }: { onPrompt: (p: string) => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-ai-400 to-primary-500 flex items-center justify-center mb-5 shadow-lg">
        <Sparkles className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-xl font-bold text-neutral-900 mb-1 text-center">
        How can I help your career today?
      </h2>
      <p className="text-sm text-neutral-500 text-center mb-8 max-w-xs">
        I have full context of your profile and career goals.
      </p>

      <div className="flex flex-wrap gap-2 justify-center max-w-lg">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => onPrompt(p)}
            className="px-4 py-2 bg-ai-100 hover:bg-ai-200 border border-ai-200 text-ai-800 rounded-full text-sm font-medium transition-colors cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- Main Component ----
export function CandidateAssistant() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>(CONVERSATIONS);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const selectedConversation = conversations.find((c) => c.id === selectedConversationId) ?? null;

  useEffect(() => {
    if (selectedConversation) {
      setMessages(selectedConversation.messages);
    } else {
      setMessages([]);
    }
  }, [selectedConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = (text: string) => {
    if (!text.trim() || isTyping) return;

    const userMsg: Message = { role: 'user', content: text.trim() };

    // If no conversation selected, create a new one
    let convId = selectedConversationId;
    if (!convId) {
      const newConv: Conversation = {
        id: `conv-${Date.now()}`,
        title: text.trim().slice(0, 32) + (text.trim().length > 32 ? '…' : ''),
        time: 'Just now',
        messages: [],
      };
      setConversations((prev) => [newConv, ...prev]);
      convId = newConv.id;
      setSelectedConversationId(convId);
    }

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const aiMsg: Message = {
        role: 'ai',
        content: getAIMockResponse(text.trim()),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);

      // Update conversation messages
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, messages: [...c.messages, userMsg, aiMsg] }
            : c
        )
      );
    }, 1200);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleNewConversation = () => {
    setSelectedConversationId(null);
    setMessages([]);
    setInputValue('');
  };

  const showWelcome = messages.length === 0 && !isTyping;

  return (
    <div
      className="flex bg-neutral-50 overflow-hidden"
      style={{ height: 'calc(100vh - 64px)' }}
    >
      {/* ---- Sidebar ---- */}
      <aside className="w-70 shrink-0 bg-white border-r border-neutral-200 flex flex-col" style={{ width: 280 }}>
        {/* New Conversation */}
        <div className="p-4 border-b border-neutral-100">
          <button
            onClick={handleNewConversation}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-primary-400 text-primary-700 rounded-xl text-sm font-semibold hover:bg-primary-50 transition-colors"
          >
            <Plus className="w-4 h-4" /> New Conversation
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto py-2">
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedConversationId(c.id)}
              className={`w-full text-left px-4 py-3 rounded-xl mx-2 transition-colors ${
                selectedConversationId === c.id
                  ? 'bg-primary-50 border border-primary-200'
                  : 'hover:bg-neutral-50'
              }`}
              style={{ width: 'calc(100% - 16px)' }}
            >
              <p className={`text-sm font-semibold truncate ${selectedConversationId === c.id ? 'text-primary-800' : 'text-neutral-800'}`}>
                {c.title}
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">{c.time}</p>
            </button>
          ))}
        </div>

        {/* Branding */}
        <div className="p-4 border-t border-neutral-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-ai-400 to-primary-500 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-800">AI Career Assistant</p>
              <p className="text-xs text-neutral-400">Powered by CareerAI</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ---- Main Chat Area ---- */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="h-14 bg-white border-b border-neutral-200 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ai-400 to-primary-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-neutral-900">AI Career Assistant</span>
                <span className="px-1.5 py-0.5 bg-ai-100 text-ai-700 rounded text-xs font-bold">Beta</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success-500" />
            <span className="text-xs text-neutral-500 font-medium">Online</span>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto">
          {showWelcome ? (
            <WelcomeScreen onPrompt={(p) => { sendMessage(p); }} />
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
              {messages.map((msg, i) => (
                <MessageBubble key={i} message={msg} />
              ))}
              {isTyping && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-neutral-200 px-4 py-4 shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-3 bg-neutral-50 border border-neutral-200 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-primary-400 focus-within:border-primary-400 transition-all">
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your career..."
                rows={1}
                className="flex-1 bg-transparent text-sm text-neutral-800 placeholder-neutral-400 resize-none focus:outline-none max-h-32 leading-relaxed"
                style={{ minHeight: '24px' }}
                onInput={(e) => {
                  const el = e.currentTarget;
                  el.style.height = 'auto';
                  el.style.height = Math.min(el.scrollHeight, 128) + 'px';
                }}
              />
              <button
                onClick={() => sendMessage(inputValue)}
                disabled={!inputValue.trim() || isTyping}
                className="w-8 h-8 bg-primary-600 hover:bg-primary-700 disabled:bg-neutral-200 disabled:cursor-not-allowed text-white rounded-lg flex items-center justify-center transition-colors shrink-0"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-neutral-400 text-center mt-2">
              AI Career Assistant uses your Career Profile to give personalized guidance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
