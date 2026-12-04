export type TenantPlan = 'starter' | 'professional' | 'enterprise' | 'trial';
export type TenantStatus = 'active' | 'trial' | 'suspended' | 'inactive';

export interface Tenant {
  id: string;
  name: string;
  logo?: string;
  domain?: string;
  plan: TenantPlan;
  status: TenantStatus;
  recruiterCount: number;
  jobsCount: number;
  candidatesCount: number;
  aiUsage: number;
  aiLimit: number;
  mrr: number;
  joinedDate: string;
  lastActive: string;
}

export const allTenants: Tenant[] = [
  {
    id: '1',
    name: 'Stripe',
    logo: undefined,
    domain: 'stripe.com',
    plan: 'enterprise',
    status: 'active',
    recruiterCount: 24,
    jobsCount: 87,
    candidatesCount: 3420,
    aiUsage: 8542,
    aiLimit: 10000,
    mrr: 12600,
    joinedDate: 'Jan 15, 2025',
    lastActive: '5 minutes ago'
  },
  {
    id: '2',
    name: 'Vercel',
    logo: undefined,
    domain: 'vercel.com',
    plan: 'professional',
    status: 'active',
    recruiterCount: 12,
    jobsCount: 34,
    candidatesCount: 1250,
    aiUsage: 4320,
    aiLimit: 5000,
    mrr: 5400,
    joinedDate: 'Feb 3, 2025',
    lastActive: '1 hour ago'
  },
  {
    id: '3',
    name: 'Linear',
    logo: undefined,
    domain: 'linear.app',
    plan: 'professional',
    status: 'active',
    recruiterCount: 8,
    jobsCount: 22,
    candidatesCount: 890,
    aiUsage: 3100,
    aiLimit: 5000,
    mrr: 5400,
    joinedDate: 'Dec 20, 2024',
    lastActive: '30 minutes ago'
  },
  {
    id: '4',
    name: 'Notion',
    logo: undefined,
    domain: 'notion.so',
    plan: 'enterprise',
    status: 'active',
    recruiterCount: 32,
    jobsCount: 124,
    candidatesCount: 5680,
    aiUsage: 9210,
    aiLimit: 15000,
    mrr: 18900,
    joinedDate: 'Mar 8, 2025',
    lastActive: '2 hours ago'
  },
  {
    id: '5',
    name: 'Anthropic',
    logo: undefined,
    domain: 'anthropic.com',
    plan: 'enterprise',
    status: 'active',
    recruiterCount: 18,
    jobsCount: 56,
    candidatesCount: 2340,
    aiUsage: 7890,
    aiLimit: 10000,
    mrr: 12600,
    joinedDate: 'Nov 12, 2024',
    lastActive: 'Just now'
  },
  {
    id: '6',
    name: 'Figma',
    logo: undefined,
    domain: 'figma.com',
    plan: 'professional',
    status: 'active',
    recruiterCount: 15,
    jobsCount: 45,
    candidatesCount: 1780,
    aiUsage: 4650,
    aiLimit: 5000,
    mrr: 5400,
    joinedDate: 'Jan 5, 2025',
    lastActive: '15 minutes ago'
  },
  {
    id: '7',
    name: 'Startup XYZ',
    logo: undefined,
    domain: 'startupxyz.com',
    plan: 'starter',
    status: 'trial',
    recruiterCount: 3,
    jobsCount: 8,
    candidatesCount: 156,
    aiUsage: 450,
    aiLimit: 1000,
    mrr: 0,
    joinedDate: 'May 10, 2026',
    lastActive: '3 days ago'
  },
  {
    id: '8',
    name: 'TechCorp Solutions',
    logo: undefined,
    domain: 'techcorp.io',
    plan: 'starter',
    status: 'suspended',
    recruiterCount: 4,
    jobsCount: 12,
    candidatesCount: 234,
    aiUsage: 890,
    aiLimit: 1000,
    mrr: 1980,
    joinedDate: 'Feb 14, 2025',
    lastActive: '2 weeks ago'
  },
  {
    id: '9',
    name: 'Acme Recruiting',
    logo: undefined,
    domain: 'acmerecruiting.com',
    plan: 'professional',
    status: 'active',
    recruiterCount: 22,
    jobsCount: 78,
    candidatesCount: 3120,
    aiUsage: 4890,
    aiLimit: 5000,
    mrr: 5400,
    joinedDate: 'Oct 1, 2024',
    lastActive: '10 minutes ago'
  }
];
