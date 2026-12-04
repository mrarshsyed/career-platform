import { MemoryRouter, Routes, Route, Navigate } from 'react-router';
import { DashboardLayout } from './components/layouts/DashboardLayout';
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
import { UserManagement } from './pages/UserManagement';
import { RolesPermissions } from './pages/RolesPermissions';
import { ActivityLogs } from './pages/ActivityLogs';
import { Organizations } from './pages/Organizations';
import { OrganizationDetail } from './pages/OrganizationDetail';
import { Candidates } from './pages/Candidates';
import { BrandKit } from './pages/BrandKit';
import { Components } from './pages/Components';
import { Jobs } from './pages/Jobs';
import { JobCreate } from './pages/JobCreate';
import { JobDetail } from './pages/JobDetail';

// ── Candidate experience ────────────────────────────────────────────────────
import { CandidateLayout } from './pages/candidate/CandidateLayout';
import { CandidateLanding } from './pages/candidate/Landing';
import { CandidateAuth } from './pages/candidate/Auth';
import { CandidateOnboarding } from './pages/candidate/Onboarding';
import { CandidateHome } from './pages/candidate/Home';
import { CandidateOpportunities } from './pages/candidate/Opportunities';
import { CandidateApplications } from './pages/candidate/Applications';
import { CandidateProfile } from './pages/candidate/Profile';
import { CandidateIntelligence } from './pages/candidate/Intelligence';
import { CandidateSkills } from './pages/candidate/Skills';
import { CandidateAssistant } from './pages/candidate/Assistant';
import { CandidateProfileEdit } from './pages/candidate/ProfileEdit';
import { CandidateSettings } from './pages/candidate/Settings';
import { CandidateInterview } from './pages/candidate/Interview';
import { CandidateNotifications } from './pages/candidate/Notifications';
import { CandidateGrow } from './pages/candidate/Grow';
import { CandidateInbox } from './pages/candidate/Inbox';
import { CandidateOpportunityDetail } from './pages/candidate/OpportunityDetail';
import { CandidateAIApply } from './pages/candidate/AIApply';
import { CandidateOfferAnalyzer } from './pages/candidate/OfferAnalyzer';
import { CandidateCareerEvidence } from './pages/candidate/CareerEvidence';
import { CandidateResumeIntelligence } from './pages/candidate/ResumeIntelligence';
import { CandidateAITrustCenter } from './pages/candidate/AITrustCenter';
import { CandidateGrowthMode } from './pages/candidate/GrowthMode';
import { CandidatePromotionReadiness } from './pages/candidate/PromotionReadiness';
import { CandidateJobApply } from './pages/candidate/JobApply';

export default function App() {
  return (
    <MemoryRouter initialEntries={['/candidate']}>
      <Routes>
        {/* ── Job creation wizard (full-screen, outside admin shell) ── */}
        <Route path="/jobs/create" element={<JobCreate />} />

        {/* ── Admin / Recruiter experience ── */}
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="user-management" element={<UserManagement />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="roles" element={<RolesPermissions />} />
          <Route path="activity" element={<ActivityLogs />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="organizations/:id" element={<OrganizationDetail />} />
          <Route path="candidates" element={<Candidates />} />
          <Route path="recruiters" element={<div className="p-8"><h1 className="text-2xl font-bold">Recruiters — Coming Soon</h1></div>} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="jobs/:id" element={<JobDetail />} />
          <Route path="ai-insights" element={<div className="p-8"><h1 className="text-2xl font-bold">AI Insights — Coming Soon</h1></div>} />
          <Route path="analytics" element={<div className="p-8"><h1 className="text-2xl font-bold">Analytics — Coming Soon</h1></div>} />
          <Route path="assessments" element={<div className="p-8"><h1 className="text-2xl font-bold">Assessments — Coming Soon</h1></div>} />
          <Route path="reports" element={<div className="p-8"><h1 className="text-2xl font-bold">Reports — Coming Soon</h1></div>} />
          <Route path="brand-kit" element={<BrandKit />} />
          <Route path="components" element={<Components />} />
          <Route path="settings" element={<div className="p-8"><h1 className="text-2xl font-bold">Settings — Coming Soon</h1></div>} />
        </Route>

        {/* ── Candidate experience — public / standalone (no top nav) ── */}
        <Route path="/candidate" element={<CandidateLanding />} />
        <Route path="/candidate/signup" element={<CandidateAuth mode="signup" />} />
        <Route path="/candidate/signin" element={<CandidateAuth mode="signin" />} />
        <Route path="/candidate/verify" element={<CandidateAuth mode="verify" />} />
        <Route path="/candidate/onboarding" element={<CandidateOnboarding />} />

        {/* ── Candidate experience — authenticated (with top-nav shell) ── */}
        <Route element={<CandidateLayout />}>
          <Route path="/candidate/home" element={<CandidateHome />} />
          <Route path="/candidate/opportunities" element={<CandidateOpportunities />} />
          <Route path="/candidate/applications" element={<CandidateApplications />} />
          <Route path="/candidate/profile" element={<CandidateProfile />} />
          <Route path="/candidate/intelligence" element={<CandidateIntelligence />} />
          <Route path="/candidate/skills" element={<CandidateSkills />} />
          <Route path="/candidate/assistant" element={<CandidateAssistant />} />
          <Route path="/candidate/profile/edit" element={<CandidateProfileEdit />} />
          <Route path="/candidate/settings" element={<CandidateSettings />} />
          <Route path="/candidate/interview" element={<CandidateInterview />} />
          <Route path="/candidate/notifications" element={<CandidateNotifications />} />
          <Route path="/candidate/grow" element={<CandidateGrow />} />
          <Route path="/candidate/inbox" element={<CandidateInbox />} />
          <Route path="/candidate/opportunities/:id" element={<CandidateOpportunityDetail />} />
          <Route path="/candidate/ai-apply" element={<CandidateAIApply />} />
          <Route path="/candidate/offer-analyzer" element={<CandidateOfferAnalyzer />} />
          <Route path="/candidate/career-evidence" element={<CandidateCareerEvidence />} />
          <Route path="/candidate/resume" element={<CandidateResumeIntelligence />} />
          <Route path="/candidate/ai-trust"    element={<CandidateAITrustCenter />} />
          <Route path="/candidate/growth-mode" element={<CandidateGrowthMode />} />
          <Route path="/candidate/promotion"   element={<CandidatePromotionReadiness />} />
          <Route path="/candidate/apply"       element={<CandidateJobApply />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}
