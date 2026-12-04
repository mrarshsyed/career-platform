export type JobStatus = 'draft' | 'open' | 'on-hold' | 'closed' | 'cancelled';
export type ApprovalStatus = 'not-required' | 'pending' | 'approved' | 'rejected';
export type PublishedStatus = 'unpublished' | 'published' | 'scheduled';
export type AIMatchingStatus = 'enabled' | 'disabled';
export type WorkplaceType = 'remote' | 'hybrid' | 'onsite';
export type JobType = 'full-time' | 'part-time' | 'contract' | 'freelance' | 'internship';
export type Seniority = 'entry' | 'junior' | 'mid' | 'senior' | 'lead' | 'manager' | 'director' | 'executive';

export interface JobSkill {
  name: string;
  type: 'must-have' | 'preferred';
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  importance: 'low' | 'medium' | 'high' | 'critical';
  yearsRequired?: number;
}

export interface Job {
  id: string;
  jobId: string;
  title: string;
  company: string;
  department: string;
  country: string;
  city: string;
  workplaceType: WorkplaceType;
  jobType: JobType;
  staffingType: string;
  openings: number;
  applicants: number;
  shortlisted: number;
  interviews: number;
  offers: number;
  hired: number;
  topMatchCandidates: number;
  avgMatchScore: number;
  status: JobStatus;
  approvalStatus: ApprovalStatus;
  publishedStatus: PublishedStatus;
  aiMatchingStatus: AIMatchingStatus;
  recruiter: string;
  hiringManager: string;
  createdDate: string;
  closingDate: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  seniority: Seniority;
  skills: JobSkill[];
  description?: string;
  minExperience: number;
  maxExperience: number;
  industry: string;
}

export const allJobs: Job[] = [
  {
    id: '1', jobId: 'JOB-2401',
    title: 'Senior Software Engineer', company: 'Stripe', department: 'Engineering',
    country: 'USA', city: 'San Francisco', workplaceType: 'remote', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 3, applicants: 48, shortlisted: 12,
    interviews: 6, offers: 2, hired: 0, topMatchCandidates: 18, avgMatchScore: 87,
    status: 'open', approvalStatus: 'approved', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Sarah Chen', hiringManager: 'Marcus Liu', createdDate: 'Jun 1, 2026',
    closingDate: 'Jul 31, 2026', salaryMin: 160000, salaryMax: 220000, currency: 'USD',
    seniority: 'senior', minExperience: 5, maxExperience: 10, industry: 'Financial Technology',
    skills: [
      { name: 'TypeScript', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 3 },
      { name: 'React', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 3 },
      { name: 'Node.js', type: 'must-have', proficiency: 'intermediate', importance: 'high', yearsRequired: 2 },
      { name: 'AWS', type: 'preferred', proficiency: 'intermediate', importance: 'medium' },
      { name: 'GraphQL', type: 'preferred', proficiency: 'beginner', importance: 'low' },
    ]
  },
  {
    id: '2', jobId: 'JOB-2402',
    title: 'Product Manager', company: 'Vercel', department: 'Product',
    country: 'USA', city: 'New York', workplaceType: 'hybrid', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 1, applicants: 67, shortlisted: 9,
    interviews: 4, offers: 1, hired: 0, topMatchCandidates: 24, avgMatchScore: 79,
    status: 'open', approvalStatus: 'approved', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Jordan Lee', hiringManager: 'Priya Patel', createdDate: 'May 25, 2026',
    closingDate: 'Jul 15, 2026', salaryMin: 140000, salaryMax: 180000, currency: 'USD',
    seniority: 'senior', minExperience: 4, maxExperience: 8, industry: 'Developer Tools',
    skills: [
      { name: 'Product Strategy', type: 'must-have', proficiency: 'advanced', importance: 'critical' },
      { name: 'Data Analysis', type: 'must-have', proficiency: 'intermediate', importance: 'high' },
      { name: 'Agile/Scrum', type: 'must-have', proficiency: 'advanced', importance: 'high' },
      { name: 'SQL', type: 'preferred', proficiency: 'intermediate', importance: 'medium' },
    ]
  },
  {
    id: '3', jobId: 'JOB-2403',
    title: 'UX Designer', company: 'Figma', department: 'Design',
    country: 'USA', city: 'San Francisco', workplaceType: 'onsite', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 2, applicants: 34, shortlisted: 7,
    interviews: 3, offers: 0, hired: 0, topMatchCandidates: 11, avgMatchScore: 82,
    status: 'open', approvalStatus: 'approved', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Alex Rivera', hiringManager: 'Sam Torres', createdDate: 'Jun 10, 2026',
    closingDate: 'Aug 10, 2026', salaryMin: 120000, salaryMax: 160000, currency: 'USD',
    seniority: 'mid', minExperience: 3, maxExperience: 6, industry: 'Design Tools',
    skills: [
      { name: 'Figma', type: 'must-have', proficiency: 'expert', importance: 'critical', yearsRequired: 2 },
      { name: 'User Research', type: 'must-have', proficiency: 'advanced', importance: 'critical' },
      { name: 'Prototyping', type: 'must-have', proficiency: 'advanced', importance: 'high' },
      { name: 'Design Systems', type: 'preferred', proficiency: 'intermediate', importance: 'high' },
    ]
  },
  {
    id: '4', jobId: 'JOB-2404',
    title: 'Data Scientist', company: 'Anthropic', department: 'AI Research',
    country: 'USA', city: 'San Francisco', workplaceType: 'hybrid', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 4, applicants: 29, shortlisted: 5,
    interviews: 2, offers: 0, hired: 0, topMatchCandidates: 9, avgMatchScore: 91,
    status: 'open', approvalStatus: 'approved', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Sarah Chen', hiringManager: 'Dr. Wei Zhang', createdDate: 'Jun 5, 2026',
    closingDate: 'Sep 1, 2026', salaryMin: 180000, salaryMax: 260000, currency: 'USD',
    seniority: 'senior', minExperience: 4, maxExperience: 10, industry: 'Artificial Intelligence',
    skills: [
      { name: 'Python', type: 'must-have', proficiency: 'expert', importance: 'critical', yearsRequired: 4 },
      { name: 'Machine Learning', type: 'must-have', proficiency: 'expert', importance: 'critical', yearsRequired: 3 },
      { name: 'PyTorch', type: 'must-have', proficiency: 'advanced', importance: 'high', yearsRequired: 2 },
      { name: 'Statistics', type: 'must-have', proficiency: 'advanced', importance: 'critical' },
      { name: 'Spark', type: 'preferred', proficiency: 'intermediate', importance: 'medium' },
    ]
  },
  {
    id: '5', jobId: 'JOB-2405',
    title: 'DevOps Engineer', company: 'Linear', department: 'Infrastructure',
    country: 'USA', city: 'Remote', workplaceType: 'remote', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 2, applicants: 15, shortlisted: 4,
    interviews: 2, offers: 0, hired: 0, topMatchCandidates: 6, avgMatchScore: 74,
    status: 'open', approvalStatus: 'pending', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Marcus Williams', hiringManager: 'Elena Sokolov', createdDate: 'Jun 18, 2026',
    closingDate: 'Aug 1, 2026', salaryMin: 130000, salaryMax: 170000, currency: 'USD',
    seniority: 'mid', minExperience: 3, maxExperience: 7, industry: 'Developer Tools',
    skills: [
      { name: 'Kubernetes', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 2 },
      { name: 'Terraform', type: 'must-have', proficiency: 'advanced', importance: 'high', yearsRequired: 2 },
      { name: 'AWS', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 3 },
      { name: 'CI/CD', type: 'must-have', proficiency: 'advanced', importance: 'high' },
    ]
  },
  {
    id: '6', jobId: 'JOB-2406',
    title: 'Frontend Engineer', company: 'Notion', department: 'Engineering',
    country: 'USA', city: 'New York', workplaceType: 'hybrid', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 5, applicants: 89, shortlisted: 18,
    interviews: 8, offers: 3, hired: 1, topMatchCandidates: 32, avgMatchScore: 85,
    status: 'open', approvalStatus: 'approved', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Priya Patel', hiringManager: 'Chris Park', createdDate: 'May 20, 2026',
    closingDate: 'Jul 20, 2026', salaryMin: 140000, salaryMax: 190000, currency: 'USD',
    seniority: 'mid', minExperience: 3, maxExperience: 7, industry: 'Productivity',
    skills: [
      { name: 'React', type: 'must-have', proficiency: 'expert', importance: 'critical', yearsRequired: 3 },
      { name: 'TypeScript', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 2 },
      { name: 'CSS/Tailwind', type: 'must-have', proficiency: 'advanced', importance: 'high' },
      { name: 'Performance Optimization', type: 'preferred', proficiency: 'intermediate', importance: 'high' },
    ]
  },
  {
    id: '7', jobId: 'JOB-2407',
    title: 'Marketing Manager', company: 'Acme Recruiting', department: 'Marketing',
    country: 'UAE', city: 'Dubai', workplaceType: 'onsite', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 1, applicants: 42, shortlisted: 8,
    interviews: 3, offers: 1, hired: 0, topMatchCandidates: 15, avgMatchScore: 71,
    status: 'on-hold', approvalStatus: 'approved', publishedStatus: 'unpublished', aiMatchingStatus: 'disabled',
    recruiter: 'Jordan Lee', hiringManager: 'Aisha Al-Rashid', createdDate: 'Apr 12, 2026',
    closingDate: 'Jun 30, 2026', salaryMin: 90000, salaryMax: 130000, currency: 'AED',
    seniority: 'manager', minExperience: 6, maxExperience: 12, industry: 'Recruitment',
    skills: [
      { name: 'Digital Marketing', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 4 },
      { name: 'SEO/SEM', type: 'must-have', proficiency: 'advanced', importance: 'high' },
      { name: 'Marketing Analytics', type: 'must-have', proficiency: 'intermediate', importance: 'high' },
    ]
  },
  {
    id: '8', jobId: 'JOB-2408',
    title: 'Backend Engineer (Go)', company: 'Stripe', department: 'Payments',
    country: 'UK', city: 'London', workplaceType: 'hybrid', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 2, applicants: 22, shortlisted: 6,
    interviews: 3, offers: 0, hired: 0, topMatchCandidates: 8, avgMatchScore: 88,
    status: 'draft', approvalStatus: 'not-required', publishedStatus: 'unpublished', aiMatchingStatus: 'enabled',
    recruiter: 'Sarah Chen', hiringManager: 'Tom Blake', createdDate: 'Jun 22, 2026',
    closingDate: 'Aug 22, 2026', salaryMin: 90000, salaryMax: 130000, currency: 'GBP',
    seniority: 'senior', minExperience: 4, maxExperience: 8, industry: 'Financial Technology',
    skills: [
      { name: 'Go', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 3 },
      { name: 'PostgreSQL', type: 'must-have', proficiency: 'advanced', importance: 'high', yearsRequired: 2 },
      { name: 'gRPC', type: 'preferred', proficiency: 'intermediate', importance: 'medium' },
    ]
  },
  {
    id: '9', jobId: 'JOB-2409',
    title: 'Security Engineer', company: 'Anthropic', department: 'Security',
    country: 'USA', city: 'San Francisco', workplaceType: 'onsite', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 1, applicants: 11, shortlisted: 3,
    interviews: 1, offers: 0, hired: 0, topMatchCandidates: 4, avgMatchScore: 93,
    status: 'open', approvalStatus: 'pending', publishedStatus: 'published', aiMatchingStatus: 'enabled',
    recruiter: 'Alex Rivera', hiringManager: 'Dr. Wei Zhang', createdDate: 'Jun 15, 2026',
    closingDate: 'Sep 15, 2026', salaryMin: 200000, salaryMax: 280000, currency: 'USD',
    seniority: 'senior', minExperience: 6, maxExperience: 12, industry: 'Artificial Intelligence',
    skills: [
      { name: 'Penetration Testing', type: 'must-have', proficiency: 'expert', importance: 'critical', yearsRequired: 4 },
      { name: 'Cloud Security', type: 'must-have', proficiency: 'advanced', importance: 'critical', yearsRequired: 3 },
      { name: 'SOC 2', type: 'must-have', proficiency: 'advanced', importance: 'high' },
    ]
  },
  {
    id: '10', jobId: 'JOB-2410',
    title: 'HR Business Partner', company: 'Notion', department: 'People',
    country: 'USA', city: 'New York', workplaceType: 'hybrid', jobType: 'full-time',
    staffingType: 'Direct Hire', openings: 1, applicants: 38, shortlisted: 9,
    interviews: 5, offers: 2, hired: 1, topMatchCandidates: 13, avgMatchScore: 76,
    status: 'closed', approvalStatus: 'approved', publishedStatus: 'unpublished', aiMatchingStatus: 'disabled',
    recruiter: 'Marcus Williams', hiringManager: 'Lisa Chen', createdDate: 'Apr 1, 2026',
    closingDate: 'May 31, 2026', salaryMin: 100000, salaryMax: 140000, currency: 'USD',
    seniority: 'senior', minExperience: 5, maxExperience: 10, industry: 'Productivity',
    skills: [
      { name: 'HR Strategy', type: 'must-have', proficiency: 'advanced', importance: 'critical' },
      { name: 'Employee Relations', type: 'must-have', proficiency: 'advanced', importance: 'high' },
    ]
  },
];

export const jobStatusConfig: Record<JobStatus, { label: string; bg: string; text: string; dot: string }> = {
  draft: { label: 'Draft', bg: 'bg-neutral-100', text: 'text-neutral-600', dot: 'bg-neutral-400' },
  open: { label: 'Open', bg: 'bg-success-100', text: 'text-success-700', dot: 'bg-success-500' },
  'on-hold': { label: 'On Hold', bg: 'bg-warning-100', text: 'text-warning-700', dot: 'bg-warning-500' },
  closed: { label: 'Closed', bg: 'bg-neutral-200', text: 'text-neutral-700', dot: 'bg-neutral-500' },
  cancelled: { label: 'Cancelled', bg: 'bg-error-100', text: 'text-error-700', dot: 'bg-error-500' },
};

export const approvalStatusConfig: Record<ApprovalStatus, { label: string; bg: string; text: string }> = {
  'not-required': { label: 'N/A', bg: 'bg-neutral-100', text: 'text-neutral-500' },
  pending: { label: 'Pending', bg: 'bg-warning-100', text: 'text-warning-700' },
  approved: { label: 'Approved', bg: 'bg-success-100', text: 'text-success-700' },
  rejected: { label: 'Rejected', bg: 'bg-error-100', text: 'text-error-700' },
};

export const publishedStatusConfig: Record<PublishedStatus, { label: string; bg: string; text: string }> = {
  unpublished: { label: 'Unpublished', bg: 'bg-neutral-100', text: 'text-neutral-600' },
  published: { label: 'Published', bg: 'bg-primary-100', text: 'text-primary-700' },
  scheduled: { label: 'Scheduled', bg: 'bg-secondary-100', text: 'text-secondary-700' },
};
