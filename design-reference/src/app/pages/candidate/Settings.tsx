import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  User,
  Shield,
  Eye,
  Compass,
  Search,
  Zap,
  Bell,
  Mail,
  Lock,
  FileText,
  AlertTriangle,
  LogOut,
  Check,
  X,
  Info,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type Section =
  | 'account'
  | 'security'
  | 'visibility'
  | 'career'
  | 'jobsearch'
  | 'aiapply'
  | 'notifications'
  | 'email'
  | 'privacy'
  | 'data'
  | 'danger';

// ─── Nav Items ────────────────────────────────────────────────────────────────

const NAV_ITEMS: { id: Section; label: string; Icon: React.ElementType; danger?: boolean }[] = [
  { id: 'account', label: 'Account', Icon: User },
  { id: 'security', label: 'Security', Icon: Shield },
  { id: 'visibility', label: 'Profile Visibility', Icon: Eye },
  { id: 'career', label: 'Career Preferences', Icon: Compass },
  { id: 'jobsearch', label: 'Job Search Status', Icon: Search },
  { id: 'aiapply', label: 'AI Apply', Icon: Zap },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'email', label: 'Email Preferences', Icon: Mail },
  { id: 'privacy', label: 'Privacy', Icon: Lock },
  { id: 'data', label: 'Data & Consent', Icon: FileText },
  { id: 'danger', label: 'Danger Zone', Icon: AlertTriangle, danger: true },
];

const SECTION_LABELS: Record<Section, string> = {
  account: 'Account',
  security: 'Security',
  visibility: 'Profile Visibility',
  career: 'Career Preferences',
  jobsearch: 'Job Search Status',
  aiapply: 'AI Apply',
  notifications: 'Notifications',
  email: 'Email Preferences',
  privacy: 'Privacy',
  data: 'Data & Consent',
  danger: 'Danger Zone',
};

// ─── Shared Sub-components ────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={disabled ? undefined : onChange}
      disabled={disabled}
      className={`relative w-11 h-6 rounded-full transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${checked ? 'bg-primary-600' : 'bg-neutral-300'}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
  badge,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  badge?: string;
}) {
  return (
    <div className="flex items-start justify-between py-4 border-b border-neutral-100 last:border-0">
      <div className="flex-1 pr-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-neutral-800">{label}</span>
          {badge && (
            <span className="px-2 py-0.5 text-xs font-medium bg-neutral-100 text-neutral-500 rounded-full">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="text-xs text-neutral-500 mt-0.5">{description}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  placeholder?: string;
  readOnly?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange?.(e.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        className={`px-3 py-2.5 text-sm border rounded-lg outline-none transition-colors ${
          readOnly
            ? 'bg-neutral-100 text-neutral-500 border-neutral-200 cursor-default'
            : 'bg-white text-neutral-900 border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100'
        }`}
      />
    </div>
  );
}

function SectionSaveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
    >
      <Check className="w-4 h-4" />
      Save Changes
    </button>
  );
}

// ─── Account Section ──────────────────────────────────────────────────────────

function AccountSection() {
  const [firstName, setFirstName] = useState('Sarah');
  const [lastName, setLastName] = useState('Chen');
  const [language, setLanguage] = useState('English');
  const [showEmailFlow, setShowEmailFlow] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Profile summary */}
      <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-xl border border-neutral-200">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold text-lg">
          SC
        </div>
        <div>
          <p className="text-base font-semibold text-neutral-900">Sarah Chen</p>
          <p className="text-sm text-neutral-500">sarah.chen@email.com</p>
          <span className="mt-1 inline-block px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded-full">
            Candidate
          </span>
        </div>
      </div>

      {/* Edit Name */}
      <div className="grid grid-cols-2 gap-4">
        <InputField label="First Name" value={firstName} onChange={setFirstName} />
        <InputField label="Last Name" value={lastName} onChange={setLastName} />
      </div>

      {/* Email */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-neutral-700">Email Address</label>
        <div className="flex items-center gap-3">
          <input
            type="email"
            value="sarah.chen@email.com"
            readOnly
            className="flex-1 px-3 py-2.5 text-sm border border-neutral-200 rounded-lg bg-neutral-100 text-neutral-500 cursor-default"
          />
          <button
            onClick={() => setShowEmailFlow(v => !v)}
            className="px-4 py-2.5 text-sm font-medium text-primary-600 border border-primary-300 rounded-lg hover:bg-primary-50 transition-colors whitespace-nowrap"
          >
            Change Email
          </button>
        </div>
        {showEmailFlow && (
          <div className="mt-3 p-4 bg-primary-50 border border-primary-200 rounded-xl space-y-3">
            <p className="text-sm text-primary-700">Enter your new email address. We'll send a confirmation link.</p>
            <InputField
              label="New Email Address"
              value={newEmail}
              onChange={setNewEmail}
              type="email"
              placeholder="new@email.com"
            />
            <div className="flex gap-2">
              <button className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors">
                Send Confirmation
              </button>
              <button
                onClick={() => { setShowEmailFlow(false); setNewEmail(''); }}
                className="px-4 py-2 text-sm font-medium text-neutral-600 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Language */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-neutral-700">Language</label>
        <select
          value={language}
          onChange={e => setLanguage(e.target.value)}
          className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 appearance-none"
        >
          {['English', 'Spanish', 'French', 'German', 'Japanese', 'Mandarin'].map(l => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </div>

      {saved && (
        <div className="flex items-center gap-2 text-sm text-success-700">
          <Check className="w-4 h-4" />
          Account settings saved
        </div>
      )}

      <SectionSaveButton onClick={handleSave} />
    </div>
  );
}

// ─── Security Section ─────────────────────────────────────────────────────────

function SecuritySection() {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);

  const handleUpdatePw = () => {
    if (!currentPw || !newPw || !confirmPw) {
      setPwError('All fields are required');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('Passwords do not match');
      return;
    }
    if (newPw.length < 8) {
      setPwError('Password must be at least 8 characters');
      return;
    }
    setPwError('');
    setPwSuccess(true);
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setTimeout(() => setPwSuccess(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Change Password */}
      <div>
        <h3 className="text-base font-semibold text-neutral-800 mb-4">Change Password</h3>
        <div className="space-y-3">
          <InputField
            label="Current Password"
            value={currentPw}
            onChange={setCurrentPw}
            type="password"
            placeholder="Enter current password"
          />
          <InputField
            label="New Password"
            value={newPw}
            onChange={setNewPw}
            type="password"
            placeholder="Min 8 characters"
          />
          <InputField
            label="Confirm New Password"
            value={confirmPw}
            onChange={setConfirmPw}
            type="password"
            placeholder="Repeat new password"
          />
          {pwError && <p className="text-xs text-error-600">{pwError}</p>}
          {pwSuccess && (
            <div className="flex items-center gap-2 text-sm text-success-700">
              <Check className="w-4 h-4" />
              Password updated successfully
            </div>
          )}
          <button
            onClick={handleUpdatePw}
            className="px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Update Password
          </button>
        </div>
      </div>

      {/* 2FA */}
      <div className="border-t border-neutral-100 pt-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-semibold text-neutral-800">Two-Factor Authentication</h3>
            <p className="text-sm text-neutral-500 mt-1">Add an extra layer of security to your account</p>
          </div>
          <Toggle checked={false} onChange={() => {}} />
        </div>
        <button className="mt-3 text-sm text-neutral-400 cursor-not-allowed flex items-center gap-1.5">
          Set up 2FA
          <span className="px-1.5 py-0.5 text-xs bg-neutral-100 text-neutral-500 rounded-full">Coming Soon</span>
        </button>
      </div>

      {/* Active Sessions */}
      <div className="border-t border-neutral-100 pt-6">
        <h3 className="text-base font-semibold text-neutral-800 mb-4">Active Sessions</h3>
        <div className="space-y-3">
          {[
            { device: 'MacBook Pro', browser: 'Chrome', status: 'Active now', active: true },
            { device: 'iPhone 15', browser: 'Safari', status: '2 days ago', active: false },
          ].map(session => (
            <div
              key={session.device}
              className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl border border-neutral-200"
            >
              <div>
                <p className="text-sm font-medium text-neutral-800">
                  {session.device} · {session.browser}
                </p>
                <p className={`text-xs mt-0.5 ${session.active ? 'text-success-600' : 'text-neutral-500'}`}>
                  {session.status}
                </p>
              </div>
              {session.active && (
                <span className="w-2 h-2 bg-success-500 rounded-full" />
              )}
            </div>
          ))}
        </div>
        <button className="mt-3 text-sm text-error-600 hover:text-error-700 transition-colors">
          Sign out all other sessions
        </button>
      </div>

      {/* Account Activity */}
      <div className="border-t border-neutral-100 pt-6">
        <h3 className="text-base font-semibold text-neutral-800 mb-2">Account Activity</h3>
        <p className="text-sm text-neutral-500">
          Last login: <span className="font-medium text-neutral-700">August 29, 2026 at 9:14 AM</span>
          {' '}from <span className="font-medium text-neutral-700">San Francisco, CA</span>
        </p>
      </div>
    </div>
  );
}

// ─── Profile Visibility Section ───────────────────────────────────────────────

function VisibilitySection() {
  const [state, setState] = useState({
    visibleToRecruiters: true,
    showSalary: true,
    showContact: false,
    allowContact: true,
    hiddenFromEmployer: false,
  });

  const toggle = (key: keyof typeof state) =>
    setState(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="space-y-1">
      <ToggleRow
        label="Visible to recruiters"
        description="Your profile can be found by recruiters on CareerAI"
        checked={state.visibleToRecruiters}
        onChange={() => toggle('visibleToRecruiters')}
      />
      <ToggleRow
        label="Show salary expectations"
        description="Recruiters can see your salary range"
        checked={state.showSalary}
        onChange={() => toggle('showSalary')}
      />
      <ToggleRow
        label="Show contact information"
        description="Share your email and phone with recruiters"
        checked={state.showContact}
        onChange={() => toggle('showContact')}
      />
      <ToggleRow
        label="Allow recruiter contact"
        description="Recruiters can message you directly"
        checked={state.allowContact}
        onChange={() => toggle('allowContact')}
      />
      <ToggleRow
        label="Hidden from current employer"
        description="Prevent your current employer from seeing your profile"
        checked={state.hiddenFromEmployer}
        onChange={() => toggle('hiddenFromEmployer')}
        disabled
        badge="Coming Soon"
      />
    </div>
  );
}

// ─── Career Preferences Section (Settings) ────────────────────────────────────

type SearchStatus = 'actively' | 'open' | 'exploring' | 'not';

function CareerPreferencesSection() {
  const [status, setStatus] = useState<SearchStatus>('open');
  const [desiredRoles, setDesiredRoles] = useState(['Senior Software Engineer', 'Principal Engineer']);
  const [roleInput, setRoleInput] = useState('');
  const [workPrefs, setWorkPrefs] = useState<string[]>(['Remote', 'Hybrid']);
  const [empTypes, setEmpTypes] = useState<string[]>(['Full-Time']);
  const [minSalary, setMinSalary] = useState('180000');
  const [noticePeriod, setNoticePeriod] = useState('4 Weeks');

  const STATUSES: { id: SearchStatus; label: string }[] = [
    { id: 'actively', label: 'Actively Looking' },
    { id: 'open', label: 'Open to Opportunities' },
    { id: 'exploring', label: 'Exploring' },
    { id: 'not', label: 'Not Looking' },
  ];

  const addRole = () => {
    if (!roleInput.trim() || desiredRoles.includes(roleInput.trim())) return;
    setDesiredRoles(prev => [...prev, roleInput.trim()]);
    setRoleInput('');
  };

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, val: string) =>
    setArr(arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val]);

  return (
    <div className="space-y-6">
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Job Search Status</label>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map(s => (
            <button
              key={s.id}
              onClick={() => setStatus(s.id)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
                status === s.id
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-primary-400'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Desired Roles</label>
        <div className="flex flex-wrap gap-2 mb-3">
          {desiredRoles.map(role => (
            <span
              key={role}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-primary-50 text-primary-700 border border-primary-200 rounded-full"
            >
              {role}
              <button onClick={() => setDesiredRoles(prev => prev.filter(r => r !== role))}>
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={roleInput}
            onChange={e => setRoleInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addRole(); } }}
            placeholder="Type role and press Enter"
            className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
          <button
            onClick={addRole}
            className="px-3 py-2 text-sm font-medium text-primary-600 border border-primary-300 rounded-lg hover:bg-primary-50 transition-colors"
          >
            Add
          </button>
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-2 block">Work Preference</label>
        <div className="flex gap-2">
          {['Remote', 'Hybrid', 'Onsite'].map(p => (
            <button
              key={p}
              onClick={() => toggleArr(workPrefs, setWorkPrefs, p)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
                workPrefs.includes(p)
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-primary-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-2 block">Employment Type</label>
        <div className="flex gap-2">
          {['Full-Time', 'Part-Time', 'Contract'].map(t => (
            <button
              key={t}
              onClick={() => toggleArr(empTypes, setEmpTypes, t)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
                empTypes.includes(t)
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-primary-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-neutral-700">Minimum Salary (USD/year)</label>
          <div className="flex items-center gap-1 px-3 py-2.5 border border-neutral-300 rounded-lg bg-white">
            <span className="text-sm text-neutral-500">$</span>
            <input
              type="text"
              value={minSalary}
              onChange={e => setMinSalary(e.target.value)}
              className="flex-1 text-sm text-neutral-900 outline-none"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-neutral-700">Notice Period</label>
          <select
            value={noticePeriod}
            onChange={e => setNoticePeriod(e.target.value)}
            className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 appearance-none"
          >
            {['Immediately', '2 Weeks', '4 Weeks', '1 Month', '2 Months', '3 Months'].map(o => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>

      <SectionSaveButton onClick={() => {}} />
    </div>
  );
}

// ─── Job Search Status Section ────────────────────────────────────────────────

type JobStatus = 'actively' | 'open' | 'exploring' | 'not';

function JobSearchSection() {
  const [status, setStatus] = useState<JobStatus>('open');

  const OPTIONS: { id: JobStatus; label: string; description: string; color: string }[] = [
    {
      id: 'actively',
      label: 'Actively Looking',
      description: 'Show recruiters I am actively searching for new roles',
      color: 'success',
    },
    {
      id: 'open',
      label: 'Open to Opportunities',
      description: 'I am open to hearing about relevant roles',
      color: 'primary',
    },
    {
      id: 'exploring',
      label: 'Exploring Options',
      description: 'Casually exploring what is out there',
      color: 'warning',
    },
    {
      id: 'not',
      label: 'Not Looking',
      description: 'Do not show my profile to recruiters actively',
      color: 'neutral',
    },
  ];

  const colorMap: Record<string, string> = {
    success: 'border-success-500 bg-success-50',
    primary: 'border-primary-500 bg-primary-50',
    warning: 'border-warning-500 bg-warning-50',
    neutral: 'border-neutral-400 bg-neutral-50',
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-600">
        Your job search status controls how visible you are to recruiters on CareerAI.
      </p>
      {OPTIONS.map(opt => (
        <button
          key={opt.id}
          onClick={() => setStatus(opt.id)}
          className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
            status === opt.id ? colorMap[opt.color] : 'border-neutral-200 bg-white hover:border-neutral-300'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                status === opt.id ? 'border-primary-500' : 'border-neutral-300'
              }`}
            >
              {status === opt.id && <div className="w-2 h-2 rounded-full bg-primary-500" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-800">{opt.label}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{opt.description}</p>
            </div>
          </div>
        </button>
      ))}
      <SectionSaveButton onClick={() => {}} />
    </div>
  );
}

// ─── AI Apply Section ─────────────────────────────────────────────────────────

function AIApplySection() {
  const [enabled, setEnabled] = useState(false);
  const [minMatch, setMinMatch] = useState(75);
  const [preferredTitles, setPreferredTitles] = useState(['Senior Software Engineer']);
  const [titleInput, setTitleInput] = useState('');
  const [workPrefs, setWorkPrefs] = useState<string[]>(['Remote']);
  const [empTypes, setEmpTypes] = useState<string[]>(['Full-Time']);
  const [minSalary, setMinSalary] = useState('180000');
  const [maxApps, setMaxApps] = useState('5');

  const REQUIREMENTS = [
    { label: 'Career Profile complete (87%)', met: true },
    { label: 'Resume uploaded', met: true },
    { label: 'Career Preferences set', met: true },
    { label: 'Minimum profile strength 90% required', met: false },
  ];

  const addTitle = () => {
    if (!titleInput.trim() || preferredTitles.includes(titleInput.trim())) return;
    setPreferredTitles(prev => [...prev, titleInput.trim()]);
    setTitleInput('');
  };

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, val: string) =>
    setArr(arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val]);

  return (
    <div className="space-y-6">
      {/* Main Toggle */}
      <div className="flex items-start justify-between p-5 bg-ai-50 border border-ai-200 rounded-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-5 h-5 text-ai-600" />
            <h3 className="text-base font-semibold text-ai-800">Enable AI Apply</h3>
          </div>
          <p className="text-sm text-ai-600">
            Let AI automatically apply to matching jobs on your behalf
          </p>
        </div>
        <button
          onClick={() => setEnabled(v => !v)}
          className={`relative w-11 h-6 rounded-full transition-colors mt-1 ${enabled ? 'bg-ai-600' : 'bg-neutral-300'}`}
        >
          <span
            className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`}
          />
        </button>
      </div>

      {/* Locked State */}
      {!enabled && (
        <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xl space-y-4">
          <h4 className="text-sm font-semibold text-neutral-700">Requirements to unlock AI Apply</h4>
          <div className="space-y-3">
            {REQUIREMENTS.map(req => (
              <div key={req.label} className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    req.met ? 'bg-success-100 text-success-600' : 'bg-error-100 text-error-600'
                  }`}
                >
                  {req.met ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                </div>
                <span className={`text-sm ${req.met ? 'text-neutral-700' : 'text-error-700 font-medium'}`}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>
          {/* Progress bar */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-neutral-500">Profile strength</span>
              <span className="text-xs font-semibold text-neutral-600">87 / 90 required</span>
            </div>
            <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-error-400 rounded-full" style={{ width: '87%' }} />
            </div>
          </div>
          <p className="text-sm font-medium text-neutral-600">Complete your profile to unlock AI Apply</p>
        </div>
      )}

      {/* Config (shown when enabled) */}
      {enabled && (
        <div className="space-y-6">
          <div className="flex items-start gap-3 p-3 bg-ai-50 border border-ai-200 rounded-xl">
            <Info className="w-4 h-4 text-ai-600 shrink-0 mt-0.5" />
            <p className="text-xs text-ai-700">
              AI Apply will only apply to roles meeting ALL your criteria below.
            </p>
          </div>

          {/* Min Match Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-neutral-700">Minimum Match %</label>
              <span className="text-sm font-bold text-primary-600">{minMatch}%</span>
            </div>
            <input
              type="range"
              min={70}
              max={100}
              value={minMatch}
              onChange={e => setMinMatch(Number(e.target.value))}
              className="w-full accent-primary-600"
            />
            <div className="flex justify-between text-xs text-neutral-400 mt-1">
              <span>70%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Preferred Job Titles */}
          <div>
            <label className="text-sm font-semibold text-neutral-700 mb-3 block">Preferred Job Titles</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {preferredTitles.map(t => (
                <span
                  key={t}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-primary-50 text-primary-700 border border-primary-200 rounded-full"
                >
                  {t}
                  <button onClick={() => setPreferredTitles(prev => prev.filter(pt => pt !== t))}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={titleInput}
                onChange={e => setTitleInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTitle(); } }}
                placeholder="Add job title"
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
              />
              <button
                onClick={addTitle}
                className="px-3 py-2 text-sm font-medium text-primary-600 border border-primary-300 rounded-lg hover:bg-primary-50 transition-colors"
              >
                Add
              </button>
            </div>
          </div>

          {/* Work Preference Checkboxes */}
          <div>
            <label className="text-sm font-semibold text-neutral-700 mb-2 block">Work Preference</label>
            <div className="space-y-2">
              {['Remote', 'Hybrid', 'Onsite'].map(p => (
                <label key={p} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={workPrefs.includes(p)}
                    onChange={() => toggleArr(workPrefs, setWorkPrefs, p)}
                    className="w-4 h-4 accent-primary-600"
                  />
                  <span className="text-sm text-neutral-700">{p}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Employment Type Checkboxes */}
          <div>
            <label className="text-sm font-semibold text-neutral-700 mb-2 block">Employment Type</label>
            <div className="space-y-2">
              {['Full-Time', 'Part-Time', 'Contract'].map(t => (
                <label key={t} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={empTypes.includes(t)}
                    onChange={() => toggleArr(empTypes, setEmpTypes, t)}
                    className="w-4 h-4 accent-primary-600"
                  />
                  <span className="text-sm text-neutral-700">{t}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Salary & Apps */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">Minimum Salary (USD)</label>
              <div className="flex items-center gap-1 px-3 py-2.5 border border-neutral-300 rounded-lg bg-white">
                <span className="text-sm text-neutral-500">$</span>
                <input
                  type="text"
                  value={minSalary}
                  onChange={e => setMinSalary(e.target.value)}
                  className="flex-1 text-sm text-neutral-900 outline-none"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">Max Applications per Week</label>
              <input
                type="number"
                value={maxApps}
                onChange={e => setMaxApps(e.target.value)}
                min={1}
                max={50}
                className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <SectionSaveButton onClick={() => {}} />
        </div>
      )}
    </div>
  );
}

// ─── Notifications Section ────────────────────────────────────────────────────

function NotificationsSection() {
  const [state, setState] = useState({
    appUpdates: true,
    interviews: true,
    newMatches: true,
    profileRecs: false,
    careerInsights: true,
    aiApplyActivity: false,
    systemNotifs: true,
  });

  const toggle = (key: keyof typeof state) =>
    setState(prev => ({ ...prev, [key]: !prev[key] }));

  const ITEMS: { key: keyof typeof state; label: string; description: string }[] = [
    { key: 'appUpdates', label: 'Application Updates', description: 'Status changes on your job applications' },
    { key: 'interviews', label: 'Interview Invitations', description: 'When recruiters invite you to interview' },
    { key: 'newMatches', label: 'New Matching Opportunities', description: 'Jobs that match your profile and preferences' },
    { key: 'profileRecs', label: 'Profile Recommendations', description: 'Tips to improve your profile completeness' },
    { key: 'careerInsights', label: 'Career Insights', description: 'Market trends and career intelligence reports' },
    { key: 'aiApplyActivity', label: 'AI Apply Activity', description: 'When AI Apply submits an application on your behalf' },
    { key: 'systemNotifs', label: 'System Notifications', description: 'Platform updates and maintenance notices' },
  ];

  return (
    <div className="space-y-1">
      {ITEMS.map(item => (
        <ToggleRow
          key={item.key}
          label={item.label}
          description={item.description}
          checked={state[item.key]}
          onChange={() => toggle(item.key)}
        />
      ))}
      <div className="pt-4">
        <SectionSaveButton onClick={() => {}} />
      </div>
    </div>
  );
}

// ─── Email Preferences Section ────────────────────────────────────────────────

function EmailPreferencesSection() {
  const [state, setState] = useState({
    weeklyDigest: true,
    jobAlerts: true,
    recruiterMessages: true,
    applicationUpdates: true,
    careerTips: false,
    platformNews: false,
  });

  const toggle = (key: keyof typeof state) =>
    setState(prev => ({ ...prev, [key]: !prev[key] }));

  const ITEMS: { key: keyof typeof state; label: string; description: string }[] = [
    { key: 'weeklyDigest', label: 'Weekly Job Digest', description: 'A curated list of top matching jobs every Monday' },
    { key: 'jobAlerts', label: 'Instant Job Alerts', description: 'Real-time emails when high-match jobs are posted' },
    { key: 'recruiterMessages', label: 'Recruiter Messages', description: 'Email notifications for new recruiter messages' },
    { key: 'applicationUpdates', label: 'Application Status Updates', description: 'Email updates when your application status changes' },
    { key: 'careerTips', label: 'Career Tips & Resources', description: 'Occasional tips to advance your career' },
    { key: 'platformNews', label: 'Platform Updates & News', description: 'New features and improvements to CareerAI' },
  ];

  return (
    <div className="space-y-1">
      {ITEMS.map(item => (
        <ToggleRow
          key={item.key}
          label={item.label}
          description={item.description}
          checked={state[item.key]}
          onChange={() => toggle(item.key)}
        />
      ))}
      <div className="pt-4">
        <SectionSaveButton onClick={() => {}} />
      </div>
    </div>
  );
}

// ─── Privacy Section ──────────────────────────────────────────────────────────

function PrivacySection() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(true);
  const [personalization, setPersonalization] = useState(true);
  const [research, setResearch] = useState(false);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <ToggleRow
          label="Allow analytics"
          description="Help us understand how you use CareerAI to improve the product"
          checked={analytics}
          onChange={() => setAnalytics(v => !v)}
        />
        <ToggleRow
          label="Allow personalization"
          description="Use your activity to personalize job recommendations and insights"
          checked={personalization}
          onChange={() => setPersonalization(v => !v)}
        />
        <ToggleRow
          label="Allow research usage"
          description="Anonymized data may be used to improve AI matching algorithms"
          checked={research}
          onChange={() => setResearch(v => !v)}
        />
      </div>

      <div className="pt-2 border-t border-neutral-100 space-y-3">
        <button className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors">
          Download My Data
        </button>
        <a href="#" className="text-sm text-primary-600 hover:underline">
          View Privacy Policy
        </a>
      </div>

      <button
        onClick={() => navigate('/candidate/ai-trust')}
        className="w-full flex items-center justify-between px-5 py-4 bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-xl hover:shadow-sm transition-all"
      >
        <div className="text-left">
          <div className="text-sm font-semibold text-neutral-900">AI Trust Center</div>
          <div className="text-xs text-neutral-500 mt-0.5">Review how AI uses your data, model explanations, and full audit log</div>
        </div>
        <span className="text-primary-600 text-sm font-medium">Open →</span>
      </button>

      <SectionSaveButton onClick={() => {}} />
    </div>
  );
}

// ─── Data & Consent Section ───────────────────────────────────────────────────

function DataConsentSection() {
  const [consentData, setConsentData] = useState({
    aiProcessing: true,
    thirdPartySharing: false,
    marketingEmails: false,
    anonymousResearch: true,
  });

  const toggle = (key: keyof typeof consentData) =>
    setConsentData(prev => ({ ...prev, [key]: !prev[key] }));

  const ITEMS: { key: keyof typeof consentData; label: string; description: string }[] = [
    {
      key: 'aiProcessing',
      label: 'AI Data Processing',
      description: 'Allow CareerAI to process your profile data to power AI matching and insights',
    },
    {
      key: 'thirdPartySharing',
      label: 'Third-Party Data Sharing',
      description: 'Allow sharing your anonymized data with trusted partners for career services',
    },
    {
      key: 'marketingEmails',
      label: 'Marketing Communications',
      description: 'Receive promotional emails and offers from CareerAI',
    },
    {
      key: 'anonymousResearch',
      label: 'Anonymous Research Participation',
      description: 'Contribute anonymized data to career market research',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl">
        <p className="text-sm text-primary-700">
          Your data is handled in accordance with our{' '}
          <a href="#" className="font-medium underline">Privacy Policy</a> and{' '}
          <a href="#" className="font-medium underline">Terms of Service</a>.
          You can update your consent preferences at any time.
        </p>
      </div>

      <div className="space-y-1">
        {ITEMS.map(item => (
          <ToggleRow
            key={item.key}
            label={item.label}
            description={item.description}
            checked={consentData[item.key]}
            onChange={() => toggle(item.key)}
          />
        ))}
      </div>

      <div className="pt-2 border-t border-neutral-100">
        <button className="text-sm text-error-600 hover:underline">
          Withdraw all consent (this will limit CareerAI functionality)
        </button>
      </div>

      <SectionSaveButton onClick={() => {}} />
    </div>
  );
}

// ─── Danger Zone Section ──────────────────────────────────────────────────────

function DangerZoneSection() {
  const navigate = useNavigate();
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');

  return (
    <div className="space-y-6">
      <div className="p-6 bg-error-50 border border-error-200 rounded-xl space-y-6">
        {/* Deactivate */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-800">Deactivate Account</h3>
            <p className="text-sm text-neutral-500 mt-1">
              Temporarily hide your profile and pause all AI Apply activity. You can reactivate at any time.
            </p>
          </div>
          <button
            onClick={() => setShowDeactivate(true)}
            className="shrink-0 px-4 py-2 text-sm font-medium text-warning-700 border-2 border-warning-400 rounded-lg hover:bg-warning-50 transition-colors"
          >
            Deactivate Account
          </button>
        </div>

        {showDeactivate && (
          <div className="p-4 bg-warning-50 border border-warning-200 rounded-xl space-y-3">
            <p className="text-sm text-warning-800 font-medium">
              Are you sure you want to deactivate your account?
            </p>
            <p className="text-xs text-warning-600">
              Your profile will be hidden from recruiters and all AI Apply activity will stop. You can reactivate by logging back in.
            </p>
            <div className="flex gap-2">
              <button className="px-4 py-2 text-sm font-medium text-white bg-warning-600 rounded-lg hover:bg-warning-700 transition-colors">
                Yes, Deactivate
              </button>
              <button
                onClick={() => setShowDeactivate(false)}
                className="px-4 py-2 text-sm font-medium text-neutral-600 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="border-t border-error-200" />

        {/* Delete */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-error-700">Delete Account</h3>
            <p className="text-sm text-neutral-500 mt-1">
              Permanently delete your account and all associated data. This cannot be undone.
            </p>
          </div>
          <button
            onClick={() => setShowDelete(true)}
            className="shrink-0 px-4 py-2 text-sm font-medium text-white bg-error-600 rounded-lg hover:bg-error-700 transition-colors"
          >
            Delete Account
          </button>
        </div>

        {showDelete && (
          <div className="p-4 bg-error-100 border border-error-300 rounded-xl space-y-3">
            <p className="text-sm text-error-800 font-semibold">This cannot be undone.</p>
            <p className="text-xs text-error-700">
              Deleting your account will permanently remove all your data, applications, and profile information from CareerAI.
              Type <strong>DELETE</strong> to confirm.
            </p>
            <input
              type="text"
              value={deleteInput}
              onChange={e => setDeleteInput(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="w-full px-3 py-2.5 text-sm border border-error-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-error-500 focus:ring-2 focus:ring-error-100"
            />
            <div className="flex gap-2">
              <button
                disabled={deleteInput !== 'DELETE'}
                className="px-4 py-2 text-sm font-medium text-white bg-error-600 rounded-lg hover:bg-error-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Permanently Delete Account
              </button>
              <button
                onClick={() => { setShowDelete(false); setDeleteInput(''); }}
                className="px-4 py-2 text-sm font-medium text-neutral-600 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sign Out */}
      <button
        onClick={() => navigate('/candidate/signin')}
        className="w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-error-600 rounded-xl hover:bg-error-700 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CandidateSettings() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>('account');
  const [toast, setToast] = useState(false);

  const showToast = () => {
    setToast(true);
    setTimeout(() => setToast(false), 2000);
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'account':
        return <AccountSection />;
      case 'security':
        return <SecuritySection />;
      case 'visibility':
        return <VisibilitySection />;
      case 'career':
        return <CareerPreferencesSection />;
      case 'jobsearch':
        return <JobSearchSection />;
      case 'aiapply':
        return <AIApplySection />;
      case 'notifications':
        return <NotificationsSection />;
      case 'email':
        return <EmailPreferencesSection />;
      case 'privacy':
        return <PrivacySection />;
      case 'data':
        return <DataConsentSection />;
      case 'danger':
        return <DangerZoneSection />;
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Left Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-neutral-200 sticky top-16 h-[calc(100vh-4rem)] flex flex-col overflow-y-auto">
        <div className="p-5 border-b border-neutral-100">
          <h2 className="text-base font-semibold text-neutral-900">Settings</h2>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {NAV_ITEMS.map(({ id, label, Icon, danger }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                activeSection === id
                  ? danger
                    ? 'bg-error-50 text-error-700 font-semibold'
                    : 'bg-primary-50 text-primary-700 font-semibold'
                  : danger
                  ? 'text-error-600 hover:bg-error-50'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {/* Sign out shortcut */}
        <div className="p-3 border-t border-neutral-100">
          <button
            onClick={() => navigate('/candidate/signin')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-error-600 hover:bg-error-50 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-8 bg-neutral-50 overflow-y-auto">
        {toast && (
          <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-success-600 text-white text-sm font-medium rounded-xl shadow-lg">
            <Check className="w-4 h-4" />
            Changes saved!
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-neutral-900">{SECTION_LABELS[activeSection]}</h2>
        </div>

        <div className={`rounded-2xl border p-6 shadow-sm ${activeSection === 'danger' ? 'bg-white border-error-200' : 'bg-white border-neutral-200'}`}>
          {renderSection()}
        </div>
      </main>
    </div>
  );
}
