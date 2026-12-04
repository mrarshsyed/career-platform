import { useState } from "react";
import {
  Inbox,
  Sparkles,
  ChevronDown,
  Archive,
  Trash2,
  Reply,
  ExternalLink,
  Calendar,
  CheckSquare,
  Square,
  BellRing,
  Briefcase,
  MessageSquare,
  Zap,
  BookOpen,
  TriangleAlert,
  Gift,
  Settings,
  CheckCheck,
  ArchiveX,
  ChevronLeft,
  Clock,
  User,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Category =
  | "All Messages"
  | "Recruiter Messages"
  | "Application Updates"
  | "Interview Invitations"
  | "Opportunity Alerts"
  | "AI Recommendations"
  | "Assessment Reminders"
  | "Career Warnings"
  | "Learning Recommendations"
  | "Offer Updates"
  | "System Messages";

type Priority = "URGENT" | "GOOD NEWS" | null;

interface Message {
  id: string;
  category: Category;
  source: string;
  sourceInitials: string | null; // null = AI sparkle
  subject: string;
  preview: string;
  fullText: string;
  time: string;
  priority: Priority;
  cta: string | null;
  initiallyRead: boolean;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const MESSAGES: Message[] = [
  {
    id: "msg-01",
    category: "Interview Invitations",
    source: "Vercel Inc.",
    sourceInitials: "VR",
    subject: "Interview Invitation — Senior Frontend Engineer",
    preview:
      "Hi Sarah, we'd like to invite you for a technical interview on Monday 2 Sep at 10:00 AM...",
    fullText:
      "Hi Sarah,\n\nWe'd like to invite you for a technical interview for the Senior Frontend Engineer role at Vercel Inc.\n\nInterview Details:\n• Date: Monday, 2 September 2026\n• Time: 10:00 AM – 11:30 AM (GST)\n• Format: Technical screening (live coding + system design)\n• Platform: Zoom (link will be sent upon confirmation)\n\nPlease confirm your availability by clicking the button below. If the time doesn't work, feel free to reply with alternative slots.\n\nLooking forward to speaking with you!\n\nBest regards,\nRecruiting Team, Vercel Inc.",
    time: "2 hours ago",
    priority: "URGENT",
    cta: "Schedule Interview",
    initiallyRead: false,
  },
  {
    id: "msg-02",
    category: "Application Updates",
    source: "Stripe",
    sourceInitials: "ST",
    subject: "Application Update — Your application has been shortlisted",
    preview:
      "Great news! Your application for Senior Product Manager has moved to the shortlist stage...",
    fullText:
      "Great news!\n\nYour application for the Senior Product Manager role at Stripe has moved to the shortlist stage. You're among a select group of candidates who have impressed our hiring team.\n\nNext Steps:\n• Our team will be in touch within 3 business days to schedule a call\n• Please ensure your portfolio and case studies are up to date\n• Review the role details in your application dashboard\n\nThank you for your interest in joining Stripe. We're excited about your background and look forward to the next stage of the process.\n\nBest,\nStripe Talent Acquisition",
    time: "5 hours ago",
    priority: "GOOD NEWS",
    cta: "View Application",
    initiallyRead: false,
  },
  {
    id: "msg-03",
    category: "AI Recommendations",
    source: "AI Career Agent",
    sourceInitials: null,
    subject: "3 New Opportunities Worth Your Attention",
    preview:
      "I've found 3 roles that match your profile at 90%+. Top pick: Staff Engineer at Linear (94% match)...",
    fullText:
      "Hi Sarah,\n\nI've analysed the market and found 3 roles that match your profile at 90% or above — here's the breakdown:\n\n1. Staff Engineer at Linear — 94% match\n   Salary: AED 48K–58K/month | Remote-friendly | Series C\n\n2. Senior Engineer at Vercel — 92% match\n   Salary: AED 44K–54K/month | Hybrid Dubai | High growth\n\n3. Principal Software Engineer at Loom — 91% match\n   Salary: AED 52K–62K/month | Remote | Strong equity\n\nI recommend applying to Linear first — it closes in 4 days and competition is currently low. Your React and TypeScript skills are a direct match for their stack.\n\nWant me to draft an application message for any of these?",
    time: "8 hours ago",
    priority: null,
    cta: "View Opportunities",
    initiallyRead: false,
  },
  {
    id: "msg-04",
    category: "Opportunity Alerts",
    source: "AI Career Agent",
    sourceInitials: null,
    subject: "High Demand Role: Staff Engineer at Linear — 94% Match",
    preview:
      "This role just posted and matches 94% of your profile. Salary: AED 42K–52K. Apply before high competition...",
    fullText:
      "A high-demand role just posted that's a strong fit for you:\n\nStaff Engineer at Linear\nMatch Score: 94%\nSalary Range: AED 42,000 – 52,000/month\nLocation: Remote (MENA-friendly timezone)\nPosted: 18 hours ago\nCompetition Level: LOW (act fast)\n\nWhy this is a match:\n✓ 5+ years React experience — you have 7\n✓ TypeScript expert — confirmed via your assessment\n✓ Experience with developer tooling — matches your portfolio\n✓ Strong system design skills — your profile score is 88/100\n\nThe role typically fills within 5–7 days at Linear. I recommend applying in the next 24–48 hours for best results.\n\nShould I draft your cover message?",
    time: "Yesterday, 3:45 PM",
    priority: null,
    cta: "View Opportunity",
    initiallyRead: false,
  },
  {
    id: "msg-05",
    category: "Recruiter Messages",
    source: "Michael Torres",
    sourceInitials: "MT",
    subject: "Re: Senior Engineering Manager at Figma",
    preview:
      "Hi Sarah, thank you for your interest. I've reviewed your profile and I think you'd be a strong fit...",
    fullText:
      "Hi Sarah,\n\nThank you for your interest in the Senior Engineering Manager role at Figma. I've reviewed your profile and I think you'd be a strong fit for what we're looking for.\n\nA few things stood out to me:\n• Your experience leading cross-functional engineering teams\n• Your background in design-adjacent tooling\n• Your track record of shipping at scale\n\nI'd love to set up a 30-minute call this week to discuss the role in more detail. Would Thursday or Friday afternoon work for you?\n\nLooking forward to connecting.\n\nBest,\nMichael Torres\nSenior Technical Recruiter, Figma",
    time: "Yesterday, 11:20 AM",
    priority: null,
    cta: "Reply",
    initiallyRead: false,
  },
  {
    id: "msg-06",
    category: "Application Updates",
    source: "Notion",
    sourceInitials: "NO",
    subject: "Application Under Review — Product Lead",
    preview:
      "Your application is currently being reviewed by the hiring team. Expected timeline: 3–5 business days...",
    fullText:
      "Hi Sarah,\n\nWe wanted to let you know that your application for the Product Lead role at Notion is currently under active review by our hiring team.\n\nExpected timeline:\n• Initial review: 3–5 business days\n• If selected, you'll hear from us about a phone screen\n• Full process typically takes 3–4 weeks\n\nIn the meantime, feel free to explore our careers page and learn more about our team culture at notion.so/careers.\n\nThank you for your patience — we'll be in touch soon.\n\nNotion Talent Team",
    time: "2 days ago",
    priority: null,
    cta: "View Application",
    initiallyRead: false,
  },
  {
    id: "msg-07",
    category: "AI Recommendations",
    source: "AI Career Agent",
    sourceInitials: null,
    subject: "AWS Demand Increased 23% in Your Target Market",
    preview:
      "I've noticed that AWS skills have seen a significant demand increase in UAE tech companies. Your profile is missing...",
    fullText:
      "Hi Sarah,\n\nI've detected a significant market shift you should know about:\n\nAWS skills demand in UAE tech companies has increased 23% in the last 90 days.\n\nCurrently, your profile does not list any AWS certifications or hands-on AWS experience. This is impacting your match score for 47 roles in your target market that require AWS knowledge.\n\nRecommended action:\n→ Complete the AWS Cloud Practitioner certification (est. 20–30 hours)\n→ Add AWS projects from your current/past roles to your profile\n→ Take the CareerAI AWS Skills Assessment to verify your existing knowledge\n\nIf you complete the AWS assessment this month, I estimate your match score could improve by 8–12 points for roles in your target range.\n\nWant me to build a 4-week learning plan?",
    time: "2 days ago",
    priority: null,
    cta: "See Learning Plan",
    initiallyRead: false,
  },
  {
    id: "msg-08",
    category: "Recruiter Messages",
    source: "Emma Wilson",
    sourceInitials: "EW",
    subject: "Opportunity — VP Engineering at a Series B Startup",
    preview:
      "Hi Sarah, I came across your profile and wanted to reach out about an exciting opportunity...",
    fullText:
      "Hi Sarah,\n\nI came across your profile and wanted to reach out about an exciting opportunity I'm working on.\n\nI'm helping a well-funded Series B startup (confidential for now) hire their first VP of Engineering. The company is building infrastructure for the creator economy and has just raised $32M Series B.\n\nRole highlights:\n• Competitive salary: AED 65K–80K/month\n• Meaningful equity package (0.3–0.5%)\n• Budget to build a 20-person engineering team\n• Hybrid — Dubai HQ with remote flexibility\n\nBased on your background, I think you'd be a great candidate. Happy to share more details on a confidential call. Are you open to exploring this?\n\nBest,\nEmma Wilson\nPartner, Wilson Tech Executive Search",
    time: "3 days ago",
    priority: null,
    cta: "Reply",
    initiallyRead: false,
  },
  {
    id: "msg-09",
    category: "Application Updates",
    source: "Shopify",
    sourceInitials: "SH",
    subject: "Application Received — Platform Engineer",
    preview:
      "We've received your application and our team will review it within 5 business days...",
    fullText:
      "Hi Sarah,\n\nThank you for applying to the Platform Engineer role at Shopify!\n\nWe've received your application and our team will review it within 5 business days. You'll receive an email update on the outcome of your application.\n\nIn the meantime:\n• You can track your application status in your candidate portal\n• Explore our engineering blog at shopify.engineering\n• Learn about our culture at shopify.com/careers\n\nThank you again for your interest in Shopify. We look forward to reviewing your application.\n\nShopify Talent Team",
    time: "4 days ago",
    priority: null,
    cta: "View Application",
    initiallyRead: false,
  },
  {
    id: "msg-10",
    category: "Opportunity Alerts",
    source: "AI Career Agent",
    sourceInitials: null,
    subject: "Dream Role Alert: Principal Engineer at Figma",
    preview:
      "A role matching your career goals has been posted. 89% match. Salary aligned with your target range...",
    fullText:
      "Sarah, this one is worth your attention:\n\nPrincipal Engineer at Figma\nMatch Score: 89%\nSalary: AED 55K–70K/month (aligns with your target)\nLocation: Remote / San Francisco (MENA applicants welcome)\nPosted: 3 days ago\n\nWhy I flagged this:\n→ You listed Figma as a dream company in your preferences\n→ Your skills match 89% of the requirements\n→ The salary range aligns with your target (AED 55K+)\n→ The role is Principal-level, matching your next career step\n\nGap analysis:\n• Strong: React, TypeScript, system design, team leadership\n• Gap: Limited experience with C++ (nice-to-have, not required)\n\nThis role typically receives high applicant volumes. I recommend applying within 48 hours.\n\nShall I draft a tailored application message?",
    time: "4 days ago",
    priority: null,
    cta: "View Opportunity",
    initiallyRead: false,
  },
  {
    id: "msg-11",
    category: "Recruiter Messages",
    source: "James Park",
    sourceInitials: "JP",
    subject: "Introduction — AI Product Manager Roles in UAE",
    preview:
      "I specialize in placing senior tech talent at UAE's leading companies. I have 3 roles you may be interested in...",
    fullText:
      "Hi Sarah,\n\nI specialize in placing senior technology talent at UAE's leading companies and emerging startups. I came across your profile and wanted to introduce myself — I have 3 AI Product Manager roles that you may be interested in.\n\nRoles I'm currently working on:\n1. Head of AI Product at a Fintech — AED 55K/month\n2. Senior PM - AI/ML at a Telecom giant — AED 48K/month\n3. Director of Product at a Health Tech startup — AED 62K/month\n\nAll roles are based in Dubai with varying levels of remote flexibility.\n\nWould love to have a 20-minute call to learn more about your goals and share more details on these roles. When are you free this week?\n\nBest regards,\nJames Park\nTech Talent Partner",
    time: "5 days ago",
    priority: null,
    cta: "Reply",
    initiallyRead: true,
  },
  {
    id: "msg-12",
    category: "Application Updates",
    source: "Revolut",
    sourceInitials: "RV",
    subject: "Application Unsuccessful — Senior Data Engineer",
    preview:
      "Thank you for applying. After careful consideration, we will not be moving forward with your application...",
    fullText:
      "Dear Sarah,\n\nThank you for taking the time to apply for the Senior Data Engineer role at Revolut and for your interest in joining our team.\n\nAfter careful consideration, we will not be moving forward with your application at this time. This was a highly competitive process and the decision was not easy.\n\nWe encourage you to apply for future roles at Revolut that match your experience. We'll keep your profile on file and may reach out if a suitable position opens up.\n\nThank you again for your interest in Revolut. We wish you all the best in your job search.\n\nKind regards,\nRevolut Recruitment Team",
    time: "5 days ago",
    priority: null,
    cta: null,
    initiallyRead: true,
  },
  {
    id: "msg-13",
    category: "Assessment Reminders",
    source: "CareerAI Platform",
    sourceInitials: "CA",
    subject: "AWS Assessment Recommended — Strengthens 47 Roles",
    preview:
      "Taking the AWS Cloud Practitioner assessment could significantly improve your match score for 47 opportunities...",
    fullText:
      "Hi Sarah,\n\nWe've identified that completing the AWS Cloud Practitioner skills assessment on CareerAI could significantly strengthen your profile.\n\nHere's what completing this assessment unlocks:\n\n• Improves your match score for 47 active opportunities\n• Verifies AWS knowledge to recruiters who filter by certified skills\n• Estimated score improvement: +8 to +12 points on your Career Strength\n• Assessment duration: ~25 minutes\n\nThe assessment is adaptive and tests real-world AWS knowledge across core services including EC2, S3, Lambda, and IAM.\n\nThis is one of the highest-impact actions you can take right now to improve your visibility to employers in your target market.\n\nReady to get started?",
    time: "1 week ago",
    priority: null,
    cta: "Take Assessment",
    initiallyRead: true,
  },
  {
    id: "msg-14",
    category: "System Messages",
    source: "CareerAI Platform",
    sourceInitials: "CA",
    subject: "Your Career Strength increased to 76/100",
    preview:
      "Congratulations! Your Career Strength score has increased by 4 points this quarter based on your recent activity...",
    fullText:
      "Congratulations, Sarah!\n\nYour Career Strength Score has increased to 76/100 — up 4 points this quarter.\n\nWhat drove this improvement:\n✓ Completed 2 skills assessments (+3 pts)\n✓ Added 2 new portfolio projects (+2 pts)\n✓ Received 3 positive recruiter interactions (+1 pt)\n✗ Missing AWS certification (-2 pts, potential)\n\nYour score breakdown:\n• Profile Completeness: 88/100\n• Skills Verification: 72/100\n• Market Demand: 81/100\n• Career Trajectory: 74/100\n• Activity Level: 69/100\n\nAt 76, you're in the top 28% of candidates in your category. Reaching 80+ would put you in the top 15% — here's your personalized plan to get there.",
    time: "1 week ago",
    priority: null,
    cta: null,
    initiallyRead: true,
  },
  {
    id: "msg-15",
    category: "System Messages",
    source: "CareerAI Platform",
    sourceInitials: "CA",
    subject: "Weekly Career Intelligence Report",
    preview:
      "Your market demand remained HIGH this week. 3 new matching opportunities posted. Your profile was viewed 12 times...",
    fullText:
      "Weekly Career Intelligence Report — Week of 25 Aug 2026\n\nHi Sarah, here's your weekly market snapshot:\n\nMARKET STATUS: HIGH DEMAND\nYour skills are in high demand in the current market. Senior Frontend/Fullstack engineers with React & TypeScript expertise continue to command premium salaries in the UAE.\n\nThis Week's Highlights:\n• 3 new opportunities matched your profile (90%+ match)\n• Your profile was viewed 12 times by recruiters\n• 2 recruiters saved your profile to shortlists\n• 1 new interview invitation received (Vercel)\n\nMarket Insights:\n• Average salary for your target roles: AED 44,000–58,000/month\n• Most in-demand skills added this week: AWS, Rust, AI/ML APIs\n• Top hiring companies in UAE tech: Careem, ADIB, Noon, Talabat\n\nYour next milestone: Apply to 2 more roles this week to maintain application momentum.",
    time: "1 week ago",
    priority: null,
    cta: "View Report",
    initiallyRead: true,
  },
];

// ─── Category metadata ─────────────────────────────────────────────────────────

const CATEGORY_META: {
  name: Category;
  icon: any;
  borderClass: string;
  bgClass: string;
}[] = [
  {
    name: "All Messages",
    icon: Inbox,
    borderClass: "border-neutral-300",
    bgClass: "bg-neutral-100",
  },
  {
    name: "Recruiter Messages",
    icon: MessageSquare,
    borderClass: "border-secondary-500",
    bgClass: "bg-secondary-100",
  },
  {
    name: "Application Updates",
    icon: Briefcase,
    borderClass: "border-primary-500",
    bgClass: "bg-primary-100",
  },
  {
    name: "Interview Invitations",
    icon: Calendar,
    borderClass: "border-error-500",
    bgClass: "bg-error-100",
  },
  {
    name: "Opportunity Alerts",
    icon: Zap,
    borderClass: "border-ai-500",
    bgClass: "bg-ai-100",
  },
  {
    name: "AI Recommendations",
    icon: Sparkles,
    borderClass: "border-ai-500",
    bgClass: "bg-ai-100",
  },
  {
    name: "Assessment Reminders",
    icon: CheckSquare,
    borderClass: "border-neutral-300",
    bgClass: "bg-neutral-100",
  },
  {
    name: "Career Warnings",
    icon: TriangleAlert,
    borderClass: "border-warning-500",
    bgClass: "bg-warning-100",
  },
  {
    name: "Learning Recommendations",
    icon: BookOpen,
    borderClass: "border-neutral-300",
    bgClass: "bg-neutral-100",
  },
  {
    name: "Offer Updates",
    icon: Gift,
    borderClass: "border-success-500",
    bgClass: "bg-success-100",
  },
  {
    name: "System Messages",
    icon: Settings,
    borderClass: "border-neutral-300",
    bgClass: "bg-neutral-100",
  },
];

function getBorderClass(msg: Message): string {
  switch (msg.category) {
    case "Recruiter Messages":
      return "border-secondary-500";
    case "Application Updates":
      return "border-primary-500";
    case "Interview Invitations":
      return "border-error-500";
    case "Opportunity Alerts":
    case "AI Recommendations":
      return "border-ai-500";
    default:
      return "border-neutral-300";
  }
}

function getUnreadCountForCategory(
  cat: Category,
  readSet: Set<string>
): number {
  return MESSAGES.filter((m) => {
    const isRead = m.initiallyRead || readSet.has(m.id);
    if (cat === "All Messages") return !isRead;
    return m.category === cat && !isRead;
  }).length;
}

function AIAvatar() {
  return (
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-ai-400 to-ai-600 flex items-center justify-center flex-shrink-0 shadow-sm">
      <Sparkles className="w-4 h-4 text-white" />
    </div>
  );
}

function InitialsAvatar({
  initials,
  category,
}: {
  initials: string;
  category: Category;
}) {
  const colorMap: Record<string, string> = {
    "Recruiter Messages": "bg-secondary-100 text-secondary-700",
    "Application Updates": "bg-primary-100 text-primary-700",
    "Interview Invitations": "bg-error-100 text-error-700",
    "Opportunity Alerts": "bg-ai-100 text-ai-700",
    "AI Recommendations": "bg-ai-100 text-ai-700",
    "Assessment Reminders": "bg-neutral-100 text-neutral-700",
    "System Messages": "bg-neutral-100 text-neutral-700",
  };
  const cls =
    colorMap[category] || "bg-neutral-100 text-neutral-700";
  return (
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${cls}`}
    >
      {initials}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export function CandidateInbox() {
  const [activeCategory, setActiveCategory] = useState<Category>("All Messages");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [readMessages, setReadMessages] = useState<Set<string>>(new Set());
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "priority">(
    "newest"
  );
  const [bulkSelectAll, setBulkSelectAll] = useState(false);
  const [selectedBulk, setSelectedBulk] = useState<Set<string>>(new Set());
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [archivedIds, setArchivedIds] = useState<Set<string>>(new Set());

  const markRead = (id: string) => {
    setReadMessages((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const isRead = (msg: Message) =>
    msg.initiallyRead || readMessages.has(msg.id);

  const handleSelectMessage = (id: string) => {
    if (selectedId === id) {
      setSelectedId(null);
    } else {
      setSelectedId(id);
      markRead(id);
    }
  };

  const handleMarkAllRead = () => {
    const ids = MESSAGES.map((m) => m.id);
    setReadMessages(new Set(ids));
  };

  const handleArchiveAll = () => {
    const ids = filtered.map((m) => m.id);
    setArchivedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
    setSelectedId(null);
  };

  const handleArchive = (id: string) => {
    setArchivedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (selectedId === id) setSelectedId(null);
  };

  const handleDelete = (id: string) => {
    handleArchive(id);
  };

  const handleBulkToggle = (id: string) => {
    setSelectedBulk((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Filter
  const base = MESSAGES.filter((m) => !archivedIds.has(m.id));
  const filtered =
    activeCategory === "All Messages"
      ? base
      : base.filter((m) => m.category === activeCategory);

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortOrder === "oldest") return 0; // already in reverse for "oldest" simulation
    if (sortOrder === "priority") {
      const pa = a.priority === "URGENT" ? 0 : a.priority === "GOOD NEWS" ? 1 : 2;
      const pb = b.priority === "URGENT" ? 0 : b.priority === "GOOD NEWS" ? 1 : 2;
      return pa - pb;
    }
    return 0; // newest = original order
  });

  const totalUnread = getUnreadCountForCategory("All Messages", readMessages);

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex gap-6 items-start">
        {/* ── Sidebar ── */}
        <aside className="w-[280px] flex-shrink-0 bg-white rounded-2xl border border-neutral-100 shadow-sm overflow-hidden">
          {/* Sidebar header */}
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center gap-2">
            <Inbox className="w-5 h-5 text-primary-600" />
            <span className="font-semibold text-neutral-900 text-base">
              Career Inbox
            </span>
            {totalUnread > 0 && (
              <span className="ml-auto bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[22px] text-center">
                {totalUnread}
              </span>
            )}
          </div>

          {/* Category list */}
          <nav className="py-2">
            {CATEGORY_META.map((cat) => {
              const unread = getUnreadCountForCategory(cat.name, readMessages);
              const isActive = activeCategory === cat.name;
              const Icon = cat.icon;
              const isUrgent = cat.name === "Interview Invitations" && unread > 0;
              return (
                <button
                  key={cat.name}
                  onClick={() => {
                    setActiveCategory(cat.name);
                    setSelectedId(null);
                  }}
                  className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm transition-colors text-left group ${
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? "text-primary-600" : "text-neutral-400 group-hover:text-neutral-600"
                    }`}
                  />
                  <span className={`flex-1 truncate ${isActive ? "font-semibold" : "font-normal"}`}>
                    {cat.name}
                  </span>
                  {isUrgent ? (
                    <span className="bg-error-100 text-error-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {unread} URGENT
                    </span>
                  ) : unread > 0 ? (
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                        isActive
                          ? "bg-primary-100 text-primary-700"
                          : "bg-neutral-200 text-neutral-600"
                      }`}
                    >
                      {unread}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Sidebar actions */}
          <div className="px-5 py-4 border-t border-neutral-100 flex flex-col gap-2">
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg bg-primary-50 text-primary-700 text-xs font-medium hover:bg-primary-100 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
            <button
              onClick={handleArchiveAll}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-neutral-500 text-xs font-medium hover:bg-neutral-100 transition-colors"
            >
              <ArchiveX className="w-4 h-4" />
              Archive All
            </button>
          </div>
        </aside>

        {/* ── Main area ── */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-neutral-900 truncate">
                {activeCategory}
              </h1>
              <p className="text-xs text-neutral-500 mt-0.5">
                {getUnreadCountForCategory(activeCategory, readMessages)} unread
                &middot; {sorted.length} total
              </p>
            </div>

            {/* Bulk checkbox */}
            <button
              onClick={() => {
                if (bulkSelectAll) {
                  setBulkSelectAll(false);
                  setSelectedBulk(new Set());
                } else {
                  setBulkSelectAll(true);
                  setSelectedBulk(new Set(sorted.map((m) => m.id)));
                }
              }}
              className="text-neutral-400 hover:text-neutral-600 transition-colors"
              title="Select all"
            >
              {bulkSelectAll ? (
                <CheckSquare className="w-4 h-4 text-primary-600" />
              ) : (
                <Square className="w-4 h-4" />
              )}
            </button>

            {/* Sort dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowSortDropdown((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-600 hover:border-neutral-300 transition-colors"
              >
                <Clock className="w-3 h-3" />
                {sortOrder === "newest"
                  ? "Newest"
                  : sortOrder === "oldest"
                  ? "Oldest"
                  : "Priority"}
                <ChevronDown className="w-3 h-3" />
              </button>
              {showSortDropdown && (
                <div className="absolute right-0 top-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg z-20 min-w-[120px] overflow-hidden">
                  {(["newest", "oldest", "priority"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setSortOrder(s);
                        setShowSortDropdown(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs capitalize transition-colors ${
                        sortOrder === s
                          ? "bg-primary-50 text-primary-700 font-medium"
                          : "text-neutral-700 hover:bg-neutral-50"
                      }`}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bulk action bar */}
          {selectedBulk.size > 0 && (
            <div className="flex items-center gap-3 mb-3 px-4 py-2 bg-primary-50 rounded-xl border border-primary-100">
              <span className="text-xs text-primary-700 font-medium flex-1">
                {selectedBulk.size} selected
              </span>
              <button
                onClick={() => {
                  selectedBulk.forEach((id) => markRead(id));
                  setSelectedBulk(new Set());
                  setBulkSelectAll(false);
                }}
                className="text-xs text-primary-700 hover:text-primary-800 font-medium"
              >
                Mark read
              </button>
              <button
                onClick={() => {
                  setArchivedIds((prev) => {
                    const next = new Set(prev);
                    selectedBulk.forEach((id) => next.add(id));
                    return next;
                  });
                  setSelectedBulk(new Set());
                  setBulkSelectAll(false);
                }}
                className="text-xs text-neutral-500 hover:text-neutral-700"
              >
                Archive
              </button>
            </div>
          )}

          {/* Message list */}
          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-neutral-400">
              <Inbox className="w-10 h-10 mb-3 opacity-40" />
              <p className="text-sm font-medium">No messages here</p>
              <p className="text-xs mt-1">This category is empty or all messages are archived.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sorted.map((msg) => {
                const read = isRead(msg);
                const expanded = selectedId === msg.id;
                const border = getBorderClass(msg);
                const bulkChecked = selectedBulk.has(msg.id);

                return (
                  <div key={msg.id} className="group">
                    {/* Message row */}
                    <div
                      className={`relative flex items-start gap-3 px-4 py-3.5 rounded-xl border-l-4 cursor-pointer transition-all duration-150 ${border} ${
                        read
                          ? "bg-neutral-50 border border-neutral-100 border-l-4"
                          : "bg-white border border-neutral-200 shadow-sm"
                      } ${expanded ? "rounded-b-none" : ""} hover:shadow-md`}
                      onClick={() => handleSelectMessage(msg.id)}
                    >
                      {/* Bulk checkbox */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBulkToggle(msg.id);
                        }}
                        className="mt-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        {bulkChecked ? (
                          <CheckSquare className="w-4 h-4 text-primary-600" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-300" />
                        )}
                      </button>

                      {/* Unread dot */}
                      <div className="mt-2 flex-shrink-0">
                        {!read ? (
                          <div className="w-2 h-2 rounded-full bg-primary-500" />
                        ) : (
                          <div className="w-2 h-2" />
                        )}
                      </div>

                      {/* Avatar */}
                      {msg.sourceInitials === null ? (
                        <AIAvatar />
                      ) : (
                        <InitialsAvatar
                          initials={msg.sourceInitials}
                          category={msg.category}
                        />
                      )}

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 flex-wrap">
                          <span className="text-xs text-neutral-500 font-medium truncate max-w-[140px]">
                            {msg.source}
                          </span>
                          {msg.priority === "URGENT" && (
                            <span className="bg-error-100 text-error-700 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                              URGENT
                            </span>
                          )}
                          {msg.priority === "GOOD NEWS" && (
                            <span className="bg-success-100 text-success-700 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                              GOOD NEWS
                            </span>
                          )}
                          <span className="ml-auto text-xs text-neutral-400 whitespace-nowrap flex-shrink-0">
                            {msg.time}
                          </span>
                        </div>
                        <p
                          className={`text-sm mt-0.5 truncate ${
                            !read
                              ? "font-semibold text-neutral-900"
                              : "font-normal text-neutral-700"
                          }`}
                        >
                          {msg.subject}
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">
                          {msg.preview}
                        </p>
                      </div>

                      {/* CTA + micro-actions */}
                      <div className="flex items-center gap-2 flex-shrink-0 ml-1">
                        {msg.cta && !expanded && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectMessage(msg.id);
                            }}
                            className="hidden sm:block bg-primary-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-primary-700 transition-colors whitespace-nowrap opacity-0 group-hover:opacity-100"
                          >
                            {msg.cta}
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleArchive(msg.id);
                          }}
                          className="text-neutral-300 hover:text-neutral-500 transition-colors opacity-0 group-hover:opacity-100"
                          title="Archive"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(msg.id);
                          }}
                          className="text-neutral-300 hover:text-error-500 transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded detail panel */}
                    {expanded && (
                      <div className="bg-white border border-neutral-200 border-t-0 rounded-b-xl px-6 py-5 shadow-sm">
                        {/* Detail header */}
                        <div className="flex items-start gap-4 mb-5">
                          <button
                            onClick={() => setSelectedId(null)}
                            className="flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-800 transition-colors mt-0.5"
                          >
                            <ChevronLeft className="w-3 h-3" />
                            Collapse
                          </button>
                          <div className="flex-1" />
                          <div className="flex items-center gap-2 text-xs text-neutral-400">
                            <Clock className="w-3.5 h-3.5" />
                            {msg.time}
                          </div>
                        </div>

                        {/* Sender info */}
                        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-neutral-100">
                          {msg.sourceInitials === null ? (
                            <AIAvatar />
                          ) : (
                            <InitialsAvatar
                              initials={msg.sourceInitials}
                              category={msg.category}
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-neutral-900">
                              {msg.source}
                            </p>
                            <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                              <User className="w-3 h-3" />
                              {msg.category}
                            </p>
                          </div>
                          {msg.priority === "URGENT" && (
                            <span className="ml-auto bg-error-100 text-error-700 text-xs font-bold px-3 py-1 rounded-full">
                              URGENT
                            </span>
                          )}
                          {msg.priority === "GOOD NEWS" && (
                            <span className="ml-auto bg-success-100 text-success-700 text-xs font-bold px-3 py-1 rounded-full">
                              GOOD NEWS
                            </span>
                          )}
                        </div>

                        {/* Subject */}
                        <h2 className="text-base font-bold text-neutral-900 mb-4">
                          {msg.subject}
                        </h2>

                        {/* Full message body */}
                        <div className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line mb-6">
                          {msg.fullText}
                        </div>

                        {/* Action row */}
                        <div className="flex items-center gap-3 pt-4 border-t border-neutral-100">
                          {msg.cta && (
                            <button className="bg-primary-600 text-white text-sm px-5 py-2 rounded-xl hover:bg-primary-700 transition-colors font-medium flex items-center gap-2">
                              {msg.category === "Recruiter Messages" ? (
                                <Reply className="w-4 h-4" />
                              ) : msg.category === "Interview Invitations" ? (
                                <Calendar className="w-4 h-4" />
                              ) : (
                                <ExternalLink className="w-4 h-4" />
                              )}
                              {msg.cta}
                            </button>
                          )}
                          {msg.category === "Recruiter Messages" && (
                            <button className="border border-neutral-200 text-neutral-600 text-sm px-5 py-2 rounded-xl hover:bg-neutral-50 transition-colors font-medium flex items-center gap-2">
                              <BellRing className="w-4 h-4" />
                              Remind me later
                            </button>
                          )}
                          <div className="ml-auto flex items-center gap-2">
                            <button
                              onClick={() => handleArchive(msg.id)}
                              className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-700 transition-colors px-2 py-1 rounded-lg hover:bg-neutral-100"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              Archive
                            </button>
                            <button
                              onClick={() => handleDelete(msg.id)}
                              className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-error-600 transition-colors px-2 py-1 rounded-lg hover:bg-error-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
