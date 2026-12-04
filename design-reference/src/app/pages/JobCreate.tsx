import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowLeft, Briefcase, Building2, MapPin, DollarSign, Target, FileText,
  Sparkles, ClipboardList, GitBranch, Zap, Folder, Globe, CheckSquare,
  ChevronRight, Save, X, Plus, Trash2, AlertCircle, CheckCircle,
  Upload, Brain, Star, Copy, Wand2, RefreshCw, Info, ChevronDown,
  Users, Shield, Clock, Edit3, Mail, ExternalLink
} from 'lucide-react';

const steps = [
  { id: 1, label: 'Basics', icon: Building2, desc: 'Org & job basics' },
  { id: 2, label: 'Location', icon: MapPin, desc: 'Location & work arrangement' },
  { id: 3, label: 'Compensation', icon: DollarSign, desc: 'Salary & benefits' },
  { id: 4, label: 'Requirements', icon: Target, desc: 'Skills & candidate profile' },
  { id: 5, label: 'Job Description', icon: FileText, desc: 'Write or generate JD' },
  { id: 6, label: 'AI Blueprint', icon: Brain, desc: 'AI hiring intelligence' },
  { id: 7, label: 'Screening', icon: ClipboardList, desc: 'Questionnaire & assessments' },
  { id: 8, label: 'Workflow', icon: GitBranch, desc: 'Stages & team' },
  { id: 9, label: 'AI Matching', icon: Zap, desc: 'Matching configuration' },
  { id: 10, label: 'Documents', icon: Folder, desc: 'Required documents' },
  { id: 11, label: 'Publishing', icon: Globe, desc: 'Visibility & channels' },
  { id: 12, label: 'Review', icon: CheckSquare, desc: 'Review & submit' },
];

const entryOptions = [
  { id: 'scratch', icon: Edit3, label: 'Start from Scratch', desc: 'Build a job step-by-step', color: 'border-neutral-200 hover:border-primary-300' },
  { id: 'ai', icon: Sparkles, label: 'Create with AI', desc: 'Describe the role, AI does the rest', color: 'border-ai-200 hover:border-ai-400 bg-gradient-to-br from-ai-50 to-primary-50', badge: 'Recommended' },
  { id: 'upload', icon: Upload, label: 'Upload Job Description', desc: 'Import PDF, DOC, or DOCX', color: 'border-neutral-200 hover:border-primary-300' },
  { id: 'template', icon: Star, label: 'Use a Template', desc: 'Start from a proven framework', color: 'border-neutral-200 hover:border-primary-300' },
  { id: 'clone', icon: Copy, label: 'Clone Existing Job', desc: 'Duplicate and modify a past job', color: 'border-neutral-200 hover:border-primary-300' },
];

const successAttributes = [
  'Communication', 'Problem Solving', 'Analytical Thinking', 'Leadership',
  'Collaboration', 'Creativity', 'Adaptability', 'Decision Making',
  'Customer Orientation', 'Attention to Detail', 'Ownership', 'Strategic Thinking'
];

const matchingFactors = [
  'Skills', 'Relevant Experience', 'Industry Experience', 'Education',
  'Certifications', 'Languages', 'Location', 'Work Authorization', 'Assessment Results', 'Cognitive Ability'
];

const aiHints = [
  { step: 1, text: 'Your job title "Senior Software Engineer" matches 480 active candidates in the system.' },
  { step: 4, text: '3 required skills were detected that will qualify 92% of your candidate pool.' },
  { step: 4, text: 'This experience requirement may significantly reduce your candidate pool.' },
  { step: 5, text: 'Similar roles commonly require SQL. Would you like to add it?' },
  { step: 6, text: "Your salary range appears below market median for this title. Consider adjusting." },
];

type SkillEntry = { name: string; type: 'must-have' | 'preferred'; proficiency: string; importance: string; years: string };

function AIHint({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <div className="flex items-start gap-3 p-3.5 bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-xl">
      <Sparkles className="w-4 h-4 text-ai-600 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-neutral-700 flex-1">{text}</p>
      <div className="flex gap-2 flex-shrink-0">
        <button className="text-xs font-medium text-primary-600 hover:text-primary-700">Apply</button>
        <button onClick={onDismiss} className="text-xs text-neutral-400 hover:text-neutral-600">Dismiss</button>
      </div>
    </div>
  );
}

function FormField({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-neutral-800 mb-1.5">
        {label}
        {required && <span className="text-error-500">*</span>}
        {hint && (
          <div className="group relative">
            <Info className="w-3.5 h-3.5 text-neutral-400 cursor-help" />
            <div className="absolute left-0 bottom-5 w-52 bg-neutral-900 text-white text-xs rounded-lg p-2 hidden group-hover:block z-10 shadow-lg">
              {hint}
            </div>
          </div>
        )}
      </label>
      {children}
    </div>
  );
}

function SelectField({ placeholder, options }: { placeholder: string; options?: string[] }) {
  return (
    <select className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white text-neutral-700 appearance-none">
      <option value="">{placeholder}</option>
      {options?.map(o => <option key={o}>{o}</option>)}
    </select>
  );
}

function InputField({ placeholder, type = 'text', defaultValue }: { placeholder?: string; type?: string; defaultValue?: string }) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      defaultValue={defaultValue}
      className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
    />
  );
}

// ── Step components ──────────────────────────────────────────────────────────

function Step1() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-5">
        <FormField label="Organization" required>
          <SelectField placeholder="Select organization" options={['CareerAI', 'Stripe', 'Vercel', 'Linear']} />
        </FormField>
        <FormField label="Business Unit">
          <SelectField placeholder="Select business unit" />
        </FormField>
        <FormField label="Company / Tenant" required>
          <SelectField placeholder="Select company" options={['Stripe Inc.', 'Vercel Corp', 'Linear Ltd']} />
        </FormField>
        <FormField label="Department" required>
          <SelectField placeholder="Select department" options={['Engineering', 'Product', 'Design', 'Marketing', 'Finance', 'People']} />
        </FormField>
      </div>
      <FormField label="Job Title" required hint="Search from master data or request a new title">
        <div className="relative">
          <InputField placeholder="e.g. Senior Software Engineer" />
          <button className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-primary-600 hover:text-primary-700 font-medium whitespace-nowrap">+ Add new</button>
        </div>
      </FormField>
      <div className="grid grid-cols-3 gap-5">
        <FormField label="Number of Openings" required>
          <InputField type="number" placeholder="1" />
        </FormField>
        <FormField label="Industry">
          <SelectField placeholder="Select industry" options={['Technology', 'Financial Services', 'Healthcare', 'AI / ML', 'SaaS', 'E-commerce']} />
        </FormField>
        <FormField label="Staffing Type">
          <SelectField placeholder="Select type" options={['Direct Hire', 'Contract', 'Contract-to-Hire', 'Temporary']} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <FormField label="Job Type" required>
          <SelectField placeholder="Select type" options={['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship']} />
        </FormField>
        <FormField label="Seniority Level">
          <SelectField placeholder="Select level" options={['Entry', 'Junior', 'Mid-Level', 'Senior', 'Lead', 'Manager', 'Director', 'Executive']} />
        </FormField>
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-800 mb-2">Workplace Type <span className="text-error-500">*</span></label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { val: 'remote', label: 'Remote', desc: 'Fully remote, any location', icon: Globe },
            { val: 'hybrid', label: 'Hybrid', desc: 'Mix of office & remote', icon: Building2 },
            { val: 'onsite', label: 'Onsite', desc: 'Office-based, specific location', icon: MapPin },
          ].map(opt => {
            const Icon = opt.icon;
            return (
              <label key={opt.val} className="flex items-start gap-3 p-4 border-2 border-neutral-200 hover:border-primary-400 rounded-xl cursor-pointer has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50 transition-colors">
                <input type="radio" name="workplace" value={opt.val} className="mt-0.5 accent-primary-600" />
                <div>
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-neutral-500" />
                    <span className="text-sm font-semibold text-neutral-900">{opt.label}</span>
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">{opt.desc}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-800 mb-2">Job Status</label>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { val: 'draft', label: 'Draft', color: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
            { val: 'open', label: 'Open', color: 'bg-success-100 text-success-700 border-success-200' },
            { val: 'on-hold', label: 'On Hold', color: 'bg-warning-100 text-warning-700 border-warning-200' },
          ].map(s => (
            <label key={s.val} className="flex items-center gap-2 px-4 py-2 border rounded-lg cursor-pointer has-[:checked]:ring-2 has-[:checked]:ring-primary-500">
              <input type="radio" name="jobstatus" value={s.val} defaultChecked={s.val === 'draft'} className="accent-primary-600" />
              <span className={`text-sm font-medium ${s.color} px-2 py-0.5 rounded-full`}>{s.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <FormField label="Job Start Date">
          <InputField type="date" />
        </FormField>
        <FormField label="Target Closing Date">
          <InputField type="date" />
        </FormField>
      </div>
    </div>
  );
}

function Step2() {
  const [isRemote, setIsRemote] = useState(false);
  return (
    <div className="space-y-5">
      <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl flex items-start gap-3">
        <Info className="w-4 h-4 text-primary-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-primary-700">Designed for global hiring including GCC, APAC, and EMEA markets.</p>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <FormField label="Country" required>
          <SelectField placeholder="Select country" options={['United States', 'United Kingdom', 'United Arab Emirates', 'Saudi Arabia', 'Singapore', 'Germany', 'Canada', 'Australia']} />
        </FormField>
        <FormField label="State / Province">
          <InputField placeholder="e.g. California" />
        </FormField>
        <FormField label="City">
          <InputField placeholder="e.g. San Francisco" />
        </FormField>
        <FormField label="Specific Work Location">
          <InputField placeholder="e.g. 185 Berry St, Floor 6" />
        </FormField>
      </div>
      <div className="flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-xl">
        <div>
          <p className="text-sm font-semibold text-neutral-900">Remote Eligible</p>
          <p className="text-xs text-neutral-500 mt-0.5">Candidates outside specified location may apply</p>
        </div>
        <button onClick={() => setIsRemote(!isRemote)} className={`relative w-11 h-6 rounded-full transition-colors ${isRemote ? 'bg-primary-500' : 'bg-neutral-300'}`}>
          <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${isRemote ? 'left-5' : 'left-0.5'}`} />
        </button>
      </div>
      {!isRemote && (
        <FormField label="Hybrid Working Details">
          <textarea
            rows={3}
            placeholder="e.g. 3 days in office (Mon–Wed), 2 days remote"
            className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
          />
        </FormField>
      )}
      <div className="border-t border-neutral-100 pt-5">
        <p className="text-sm font-semibold text-neutral-900 mb-4">Optional — Future-ready fields</p>
        <div className="grid grid-cols-2 gap-5">
          <FormField label="Travel Requirement">
            <SelectField placeholder="Select" options={['None', 'Occasional (< 25%)', 'Frequent (25–50%)', 'Extensive (> 50%)']} />
          </FormField>
          <FormField label="Relocation Support">
            <SelectField placeholder="Select" options={['Not Offered', 'Partial', 'Full Package']} />
          </FormField>
          <FormField label="Visa Sponsorship">
            <SelectField placeholder="Select" options={['Not Available', 'Available for qualified candidates', 'Available']} />
          </FormField>
          <FormField label="Work Permit Support">
            <SelectField placeholder="Select" options={['Not provided', 'Supported']} />
          </FormField>
        </div>
      </div>
    </div>
  );
}

function Step3() {
  const [showBonus, setShowBonus] = useState(false);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-5">
        <FormField label="Currency" required>
          <SelectField placeholder="Select" options={['USD', 'GBP', 'EUR', 'AED', 'SAR', 'SGD', 'CAD', 'AUD']} />
        </FormField>
        <FormField label="Salary Period" required>
          <SelectField placeholder="Select" options={['Annual', 'Monthly', 'Hourly']} />
        </FormField>
        <FormField label="Salary Visibility">
          <SelectField placeholder="Select" options={['Public', 'Candidates Only', 'Internal Only']} />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <FormField label="Minimum Salary" required>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">$</span>
            <input type="number" placeholder="120,000" className="w-full pl-7 pr-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </FormField>
        <FormField label="Maximum Salary" required>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">$</span>
            <input type="number" placeholder="180,000" className="w-full pl-7 pr-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </FormField>
      </div>
      <div className="p-4 bg-warning-50 border border-warning-200 rounded-xl flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-warning-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-warning-700">
          <span className="font-semibold">AI insight:</span> Your salary range appears below market median ($145k–$195k) for this role in San Francisco. Consider adjusting to attract top candidates.
        </p>
      </div>
      <button
        onClick={() => setShowBonus(!showBonus)}
        className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
      >
        <Plus className="w-4 h-4" />
        {showBonus ? 'Hide' : 'Add'} additional compensation
        <ChevronDown className={`w-4 h-4 transition-transform ${showBonus ? 'rotate-180' : ''}`} />
      </button>
      {showBonus && (
        <div className="grid grid-cols-2 gap-5 p-5 bg-neutral-50 rounded-xl border border-neutral-200">
          {['Bonus / Incentive', 'Commission', 'Equity / Stock', 'Housing Allowance', 'Transport Allowance', 'Other Compensation'].map(field => (
            <FormField key={field} label={field}>
              <InputField placeholder="Describe or enter amount" />
            </FormField>
          ))}
          <div className="col-span-2">
            <FormField label="Benefits">
              <textarea rows={2} placeholder="e.g. Health, dental, 401k, unlimited PTO..." className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" />
            </FormField>
          </div>
        </div>
      )}
    </div>
  );
}

function Step4() {
  const [skills, setSkills] = useState<SkillEntry[]>([
    { name: 'TypeScript', type: 'must-have', proficiency: 'Advanced', importance: 'Critical', years: '3' },
    { name: 'React', type: 'must-have', proficiency: 'Advanced', importance: 'Critical', years: '3' },
    { name: 'AWS', type: 'preferred', proficiency: 'Intermediate', importance: 'Medium', years: '' },
  ]);
  const addSkill = (type: 'must-have' | 'preferred') => {
    setSkills(prev => [...prev, { name: '', type, proficiency: 'Intermediate', importance: 'Medium', years: '' }]);
  };
  const removeSkill = (i: number) => setSkills(prev => prev.filter((_, idx) => idx !== i));

  const mustHave = skills.filter(s => s.type === 'must-have');
  const preferred = skills.filter(s => s.type === 'preferred');

  const SkillSection = ({ type, list }: { type: 'must-have' | 'preferred'; list: SkillEntry[] }) => (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${type === 'must-have' ? 'bg-error-100 text-error-700' : 'bg-neutral-100 text-neutral-600'}`}>
            {type === 'must-have' ? 'Must Have' : 'Preferred / Good to Have'}
          </span>
          <span className="text-sm text-neutral-500">{list.length} skill{list.length !== 1 ? 's' : ''}</span>
        </div>
        <button onClick={() => addSkill(type)} className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium">
          <Plus className="w-3.5 h-3.5" />
          Add Skill
        </button>
      </div>
      <div className="space-y-2">
        {list.map((sk, i) => {
          const globalIdx = skills.indexOf(sk);
          return (
            <div key={globalIdx} className="flex items-center gap-3 p-3 bg-white border border-neutral-200 rounded-xl hover:border-neutral-300 transition-colors">
              <div className="flex-1">
                <input
                  value={sk.name}
                  onChange={e => {
                    const next = [...skills];
                    next[globalIdx] = { ...sk, name: e.target.value };
                    setSkills(next);
                  }}
                  placeholder="Skill name..."
                  className="w-full text-sm font-medium text-neutral-900 border-none outline-none bg-transparent"
                />
              </div>
              <select
                value={sk.proficiency}
                onChange={e => { const n = [...skills]; n[globalIdx] = { ...sk, proficiency: e.target.value }; setSkills(n); }}
                className="px-2 py-1 border border-neutral-200 rounded-lg text-xs text-neutral-700 bg-neutral-50 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                {['Beginner', 'Intermediate', 'Advanced', 'Expert'].map(p => <option key={p}>{p}</option>)}
              </select>
              <select
                value={sk.importance}
                onChange={e => { const n = [...skills]; n[globalIdx] = { ...sk, importance: e.target.value }; setSkills(n); }}
                className={`px-2 py-1 border rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary-500 ${
                  sk.importance === 'Critical' ? 'bg-error-50 border-error-200 text-error-700' :
                  sk.importance === 'High' ? 'bg-warning-50 border-warning-200 text-warning-700' :
                  sk.importance === 'Medium' ? 'bg-primary-50 border-primary-200 text-primary-700' :
                  'bg-neutral-50 border-neutral-200 text-neutral-600'
                }`}
              >
                {['Critical', 'High', 'Medium', 'Low'].map(p => <option key={p}>{p}</option>)}
              </select>
              <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                <input
                  value={sk.years}
                  onChange={e => { const n = [...skills]; n[globalIdx] = { ...sk, years: e.target.value }; setSkills(n); }}
                  placeholder="Yrs"
                  className="w-10 px-1.5 py-1 border border-neutral-200 rounded text-xs text-center"
                />
                <span>yrs</span>
              </div>
              <button onClick={() => removeSkill(globalIdx)} className="p-1 hover:bg-error-50 rounded-lg transition-colors">
                <Trash2 className="w-3.5 h-3.5 text-neutral-400 hover:text-error-600" />
              </button>
            </div>
          );
        })}
        {list.length === 0 && (
          <div className="p-4 border-2 border-dashed border-neutral-200 rounded-xl text-center text-sm text-neutral-400">
            No {type === 'must-have' ? 'required' : 'preferred'} skills added yet
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-5">
        <FormField label="Min Experience (Years)">
          <InputField type="number" placeholder="0" />
        </FormField>
        <FormField label="Max Experience (Years)">
          <InputField type="number" placeholder="10" />
        </FormField>
        <FormField label="Seniority Level">
          <SelectField placeholder="Select" options={['Entry', 'Junior', 'Mid-Level', 'Senior', 'Lead', 'Manager', 'Director', 'Executive']} />
        </FormField>
      </div>
      <div className="grid grid-cols-3 gap-5">
        <FormField label="Min Education Level">
          <SelectField placeholder="Select" options={["High School", "Associate's", "Bachelor's", "Master's", "PhD", "Any"]} />
        </FormField>
        <FormField label="Degree">
          <SelectField placeholder="Select" options={['Computer Science', 'Engineering', 'Business', 'Any Relevant']} />
        </FormField>
        <FormField label="Certifications">
          <InputField placeholder="e.g. AWS Solutions Architect" />
        </FormField>
      </div>
      <div>
        <label className="block text-sm font-medium text-neutral-800 mb-2">Languages</label>
        <div className="flex items-center gap-2 p-3 border border-neutral-200 rounded-xl">
          <SelectField placeholder="Add language" options={['English', 'Arabic', 'French', 'Spanish', 'German', 'Mandarin', 'Japanese']} />
          <SelectField placeholder="Proficiency" options={['Basic', 'Conversational', 'Professional', 'Native']} />
          <SelectField placeholder="Required?" options={['Required', 'Preferred']} />
          <button className="px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
            Add
          </button>
        </div>
      </div>
      <SkillSection type="must-have" list={mustHave} />
      <SkillSection type="preferred" list={preferred} />
      <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl">
        <p className="text-sm font-semibold text-neutral-900 mb-4">Additional Requirements <span className="text-xs text-neutral-500 font-normal">(Optional — only use where legally / business appropriate)</span></p>
        <div className="grid grid-cols-2 gap-5">
          <FormField label="Driving License"><SelectField placeholder="Not Required" options={['Not Required', 'Required', 'Preferred']} /></FormField>
          <FormField label="Security Clearance"><SelectField placeholder="Not Required" options={['Not Required', 'Basic', 'Top Secret']} /></FormField>
          <FormField label="Work Authorization"><SelectField placeholder="Select" options={['Any', 'Citizens / PR Only', 'Sponsorship Available']} /></FormField>
          <FormField label="Availability / Joining"><SelectField placeholder="Select" options={['Immediately', 'Within 1 month', '1–3 months', 'Flexible']} /></FormField>
        </div>
      </div>
    </div>
  );
}

function Step5() {
  const [mode, setMode] = useState<'write' | 'ai' | 'upload'>('write');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [qualityScore] = useState(76);

  const handleGenerate = () => {
    setAiGenerating(true);
    setTimeout(() => { setAiGenerating(false); setAiGenerated(true); }, 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 p-1 bg-neutral-100 rounded-xl">
        {[
          { id: 'write', label: 'Write Manually', icon: Edit3 },
          { id: 'ai', label: 'Generate with AI', icon: Sparkles },
          { id: 'upload', label: 'Upload JD', icon: Upload },
        ].map(m => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id as typeof mode)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium flex-1 justify-center transition-all ${
                mode === m.id ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {m.label}
            </button>
          );
        })}
      </div>

      {mode === 'write' && (
        <div className="space-y-4">
          {['Job Summary', 'Role Purpose', 'Key Responsibilities', 'Requirements', 'Qualifications', 'Skills', 'Benefits', 'About the Company'].map(section => (
            <div key={section} className="border border-neutral-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-neutral-50 border-b border-neutral-200">
                <span className="text-sm font-semibold text-neutral-900">{section}</span>
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-1.5 text-xs text-ai-600 hover:text-ai-700 font-medium">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Improve
                  </button>
                </div>
              </div>
              <textarea
                rows={section === 'Key Responsibilities' ? 5 : 3}
                placeholder={`Write the ${section.toLowerCase()}...`}
                className="w-full px-4 py-3 text-sm text-neutral-700 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-primary-400 resize-none"
              />
            </div>
          ))}
        </div>
      )}

      {mode === 'ai' && (
        <div className="space-y-5">
          <div className="p-5 bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <Brain className="w-5 h-5 text-ai-600" />
              <h4 className="text-sm font-semibold text-neutral-900">AI Job Description Generator</h4>
            </div>
            <p className="text-sm text-neutral-600 mb-4">AI will use all information you have already entered — job title, department, skills, experience, location, and compensation — to generate a complete, structured job description.</p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-neutral-800 mb-2">Additional context (optional)</label>
              <textarea rows={3} placeholder="e.g. This is a founding engineer role. We value autonomy, fast iteration, and a pragmatic approach to shipping..." className="w-full px-3.5 py-2.5 border border-ai-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ai-400 resize-none bg-white" />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleGenerate}
                disabled={aiGenerating}
                className="flex items-center gap-2 px-5 py-2.5 bg-ai-600 hover:bg-ai-700 disabled:opacity-60 text-white rounded-lg font-medium text-sm transition-colors"
              >
                {aiGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                {aiGenerating ? 'Generating...' : 'Generate Job Description'}
              </button>
              {aiGenerated && (
                <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-ai-200 text-ai-700 rounded-lg font-medium text-sm hover:bg-ai-50 transition-colors">
                  <RefreshCw className="w-4 h-4" />
                  Regenerate
                </button>
              )}
            </div>
          </div>
          {aiGenerated && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-success-50 border border-success-200 rounded-xl">
                <CheckCircle className="w-4 h-4 text-success-600" />
                <p className="text-sm text-success-700 font-medium">AI-generated draft ready. Review and edit before saving. Changes are never automatic.</p>
              </div>
              <div className="space-y-3">
                {['Job Summary', 'Key Responsibilities', 'Requirements'].map(section => (
                  <div key={section} className="border border-ai-200 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 bg-ai-50 border-b border-ai-200">
                      <span className="text-sm font-semibold text-neutral-900">{section}</span>
                      <div className="flex gap-2">
                        <button className="text-xs font-medium text-success-600 hover:text-success-700">Accept</button>
                        <button className="text-xs font-medium text-error-600 hover:text-error-700">Reject</button>
                      </div>
                    </div>
                    <textarea rows={4} className="w-full px-4 py-3 text-sm text-neutral-700 focus:outline-none resize-none" defaultValue={`AI-generated ${section.toLowerCase()} content would appear here after generation. You can edit this directly before accepting.`} />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {['Make More Inclusive', 'Remove Bias', 'Shorten', 'Expand', 'Improve Clarity', 'Improve Writing'].map(action => (
                  <button key={action} className="px-3 py-1.5 bg-white border border-neutral-300 hover:border-ai-400 hover:text-ai-700 text-neutral-700 rounded-lg text-xs font-medium transition-colors">
                    {action}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'upload' && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-neutral-300 rounded-xl p-10 text-center hover:border-primary-400 transition-colors cursor-pointer">
            <Upload className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-neutral-900 mb-1">Drop your JD file here</p>
            <p className="text-xs text-neutral-500">Supports PDF, DOC, DOCX — max 10MB</p>
            <button className="mt-4 px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors">Browse Files</button>
          </div>
          <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl">
            <p className="text-sm text-neutral-600"><span className="font-semibold">How it works:</span> AI will extract job title, requirements, skills, and compensation data. You review every extracted field before anything is saved. AI extraction is never treated as automatically correct.</p>
          </div>
        </div>
      )}

      {/* Quality Score */}
      <div className="p-5 bg-white border border-neutral-200 rounded-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-neutral-900">Job Quality Score</span>
            <span className="text-xs text-neutral-500">optional indicator</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-32 h-2 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-warning-500 rounded-full" style={{ width: `${qualityScore}%` }} />
            </div>
            <span className="text-sm font-bold text-warning-700">{qualityScore}/100</span>
          </div>
        </div>
        <div className="space-y-1.5">
          {[
            { icon: AlertCircle, text: 'Salary range is not visible to candidates', type: 'warning' },
            { icon: CheckCircle, text: 'Responsibilities are clearly defined', type: 'success' },
            { icon: AlertCircle, text: 'Experience requirements may be too restrictive', type: 'warning' },
            { icon: Info, text: 'Adding benefits would improve candidate appeal', type: 'info' },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className={`flex items-center gap-2.5 text-xs ${item.type === 'success' ? 'text-success-700' : item.type === 'warning' ? 'text-warning-700' : 'text-neutral-600'}`}>
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                {item.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Step6() {
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>({
    'Communication': 'High', 'Problem Solving': 'Critical', 'Analytical Thinking': 'High'
  });
  const [useRecommended, setUseRecommended] = useState(true);
  const [factors] = useState<Record<string, number>>({
    'Skills': 30, 'Relevant Experience': 25, 'Industry Experience': 15,
    'Education': 10, 'Certifications': 5, 'Languages': 5, 'Location': 5, 'Assessment Results': 5
  });
  const [knockouts, setKnockouts] = useState([
    { label: 'Minimum 3 years TypeScript experience', id: 1 },
    { label: 'Must be legally authorized to work in the US', id: 2 },
  ]);

  const importanceLevels = ['Low', 'Medium', 'High', 'Critical'];
  const importanceColors: Record<string, string> = {
    Low: 'bg-neutral-100 text-neutral-600', Medium: 'bg-primary-100 text-primary-700',
    High: 'bg-warning-100 text-warning-700', Critical: 'bg-error-100 text-error-700'
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-xl flex items-start gap-3">
        <Brain className="w-5 h-5 text-ai-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-neutral-900">AI Hiring Blueprint</p>
          <p className="text-sm text-neutral-600 mt-0.5">Help AI understand what success in this role actually looks like — beyond skills and experience.</p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-neutral-900 mb-3">Success Attributes</h4>
        <div className="grid grid-cols-3 gap-2">
          {successAttributes.map(attr => {
            const selected = selectedAttrs[attr];
            return (
              <div key={attr} className={`flex items-center justify-between p-3 border rounded-xl transition-colors ${selected ? 'border-primary-300 bg-primary-50' : 'border-neutral-200 hover:border-neutral-300'}`}>
                <span className="text-sm text-neutral-800">{attr}</span>
                {selected ? (
                  <select
                    value={selected}
                    onChange={e => setSelectedAttrs(prev => ({ ...prev, [attr]: e.target.value }))}
                    onClick={e => e.stopPropagation()}
                    className={`text-xs font-semibold border-0 rounded-full px-2 py-0.5 focus:outline-none cursor-pointer ${importanceColors[selected]}`}
                  >
                    {importanceLevels.map(l => <option key={l}>{l}</option>)}
                  </select>
                ) : (
                  <button
                    onClick={() => setSelectedAttrs(prev => ({ ...prev, [attr]: 'Medium' }))}
                    className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                  >
                    + Add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-neutral-900">Matching Priorities</h4>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={useRecommended} onChange={e => setUseRecommended(e.target.checked)} className="accent-primary-600" />
            <span className="text-neutral-700">Use Recommended AI Weighting</span>
          </label>
        </div>
        {!useRecommended && (
          <div className="space-y-3">
            {Object.entries(factors).map(([factor, weight]) => (
              <div key={factor} className="flex items-center gap-4">
                <span className="text-sm text-neutral-700 w-44">{factor}</span>
                <input type="range" min={0} max={50} value={weight} readOnly className="flex-1 accent-primary-600" />
                <span className="text-sm font-semibold text-neutral-900 w-8 text-right">{weight}%</span>
              </div>
            ))}
          </div>
        )}
        {useRecommended && (
          <div className="p-3 bg-success-50 border border-success-200 rounded-xl flex items-center gap-2.5">
            <CheckCircle className="w-4 h-4 text-success-600" />
            <p className="text-sm text-success-700">AI-recommended weighting applied based on your job profile. You can customize anytime.</p>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-sm font-semibold text-neutral-900">Hard Requirements / Knockout Criteria</h4>
            <p className="text-xs text-neutral-500 mt-0.5">Candidates who do not meet these will be automatically excluded</p>
          </div>
          <button onClick={() => setKnockouts(p => [...p, { label: '', id: Date.now() }])} className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium">
            <Plus className="w-3.5 h-3.5" />
            Add Criterion
          </button>
        </div>
        <div className="space-y-2">
          {knockouts.map(ko => (
            <div key={ko.id} className="flex items-center gap-3 p-3 bg-error-50 border border-error-200 rounded-xl">
              <Shield className="w-4 h-4 text-error-600 flex-shrink-0" />
              <input
                defaultValue={ko.label}
                placeholder="Describe knockout criterion..."
                className="flex-1 text-sm text-neutral-800 border-none outline-none bg-transparent"
              />
              <button onClick={() => setKnockouts(p => p.filter(k => k.id !== ko.id))} className="p-1 hover:bg-error-100 rounded">
                <X className="w-3.5 h-3.5 text-error-500" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Step7() {
  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-neutral-900 mb-3">Pre-Screening Questionnaire</h4>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Select Questionnaire Template">
            <SelectField placeholder="Choose template" options={['Software Engineer — Standard', 'Senior Leadership — Extended', 'Technical Skills Assessment', 'No questionnaire']} />
          </FormField>
          <div className="flex items-end">
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 rounded-lg text-sm font-medium transition-colors">
              <Eye className="w-4 h-4" />
              Preview Template
            </button>
          </div>
        </div>
        <button className="mt-3 flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium">
          <Plus className="w-3.5 h-3.5" />
          Create new questionnaire template
        </button>
      </div>
      <div>
        <h4 className="text-sm font-semibold text-neutral-900 mb-1">Assessments</h4>
        <p className="text-xs text-neutral-500 mb-4">Configure when assessments are required (assessments module coming soon)</p>
        <div className="space-y-3">
          {[
            { label: 'Skill Assessment', desc: 'Technical and domain skill verification' },
            { label: 'Cognitive / IQ Assessment', desc: 'Problem-solving and analytical ability' },
            { label: 'Role-Specific Assessment', desc: 'Custom assessment for this position' },
          ].map(a => (
            <div key={a.label} className="flex items-center justify-between p-4 bg-neutral-50 border border-neutral-200 rounded-xl opacity-70">
              <div>
                <p className="text-sm font-semibold text-neutral-700">{a.label}</p>
                <p className="text-xs text-neutral-500 mt-0.5">{a.desc}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-neutral-200 text-neutral-600 rounded-full text-xs font-medium">Coming Soon</span>
                <SelectField placeholder="Not Required" options={['Not Required', 'Required before apply', 'Required after apply', 'Optional']} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Step8() {
  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-neutral-900 mb-3">Hiring Workflow</h4>
        <div className="grid grid-cols-2 gap-4 mb-3">
          <FormField label="Select Workflow">
            <SelectField placeholder="Choose workflow" options={['Standard Engineering', 'Executive Search', 'Fast-Track Hire', 'Volume Hiring']} />
          </FormField>
          <div className="flex items-end">
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 rounded-lg text-sm font-medium transition-colors">
              <Eye className="w-4 h-4" />
              Preview Workflow
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {['Applied', 'Screening', 'Technical Interview', 'Final Interview', 'Offer', 'Hired'].map((stage, i) => (
            <div key={stage} className="flex items-center gap-2 flex-shrink-0">
              <div className="px-4 py-2 bg-white border border-neutral-200 rounded-xl text-sm font-medium text-neutral-700 whitespace-nowrap shadow-sm">
                {stage}
              </div>
              {i < 5 && <ChevronRight className="w-4 h-4 text-neutral-300 flex-shrink-0" />}
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-neutral-900">Hiring Team</h4>
          <button className="flex items-center gap-1.5 text-sm text-primary-600 font-medium">
            <Plus className="w-3.5 h-3.5" />Add Member
          </button>
        </div>
        <div className="space-y-3">
          {[
            { role: 'Recruiter', name: 'Sarah Chen', avatar: 'SC', color: 'bg-primary-100 text-primary-700' },
            { role: 'Hiring Manager', name: 'Marcus Liu', avatar: 'ML', color: 'bg-secondary-100 text-secondary-700' },
          ].map(m => (
            <div key={m.role} className="flex items-center gap-4 p-4 bg-white border border-neutral-200 rounded-xl">
              <div className={`w-9 h-9 rounded-full ${m.color} flex items-center justify-center text-sm font-semibold flex-shrink-0`}>{m.avatar}</div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900">{m.name}</p>
                <p className="text-xs text-neutral-500">{m.role}</p>
              </div>
              <div className="flex items-center gap-2">
                <input type="date" className="px-2 py-1 border border-neutral-200 rounded-lg text-xs focus:outline-none" />
                <button className="p-1.5 hover:bg-error-50 rounded-lg transition-colors">
                  <Trash2 className="w-3.5 h-3.5 text-neutral-400 hover:text-error-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-neutral-900">Vendor / Agency Assignment</h4>
          <button className="flex items-center gap-1.5 text-sm text-primary-600 font-medium"><Plus className="w-3.5 h-3.5" />Add Vendor</button>
        </div>
        <div className="p-4 border-2 border-dashed border-neutral-200 rounded-xl text-center text-sm text-neutral-400">
          No vendors assigned. Add recruitment agencies to expand your candidate reach.
        </div>
      </div>
    </div>
  );
}

function Step9() {
  const [aiEnabled, setAiEnabled] = useState(true);
  const [autoShortlist, setAutoShortlist] = useState(false);
  const [aiApply, setAiApply] = useState(true);

  return (
    <div className="space-y-5">
      <div className="p-4 bg-gradient-to-r from-ai-50 to-primary-50 border border-ai-200 rounded-xl flex items-start gap-3">
        <Zap className="w-5 h-5 text-ai-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-neutral-700">Configure how the AI Matching Engine understands and processes this job. These settings shape which candidates surface — and why.</p>
      </div>
      {[
        { label: 'Enable AI Matching', desc: 'AI automatically scores and ranks candidates against this job', state: aiEnabled, set: setAiEnabled, recommended: true },
        { label: 'Accept AI Apply', desc: 'Allow candidates who have enabled AI Auto Apply to apply automatically', state: aiApply, set: setAiApply, note: 'AI Apply belongs to candidates. This setting only controls whether automated applications are accepted.' },
        { label: 'Enable AI-Assisted Shortlisting', desc: 'AI will recommend candidates above minimum score threshold for recruiter review', state: autoShortlist, set: setAutoShortlist },
      ].map(item => (
        <div key={item.label} className="flex items-start justify-between p-5 bg-white border border-neutral-200 rounded-xl">
          <div className="flex-1 pr-6">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-neutral-900">{item.label}</p>
              {item.recommended && <span className="px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-medium">Recommended ON</span>}
            </div>
            <p className="text-xs text-neutral-500 mt-1">{item.desc}</p>
            {item.note && <p className="text-xs text-primary-600 mt-1.5 font-medium">{item.note}</p>}
          </div>
          <button onClick={() => item.set(!item.state)} className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 mt-0.5 ${item.state ? 'bg-ai-500' : 'bg-neutral-300'}`}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${item.state ? 'left-5' : 'left-0.5'}`} />
          </button>
        </div>
      ))}
      {aiEnabled && (
        <div className="space-y-4 p-5 bg-neutral-50 border border-neutral-200 rounded-xl">
          <FormField label="Minimum Recommended Match Score" hint="Candidates below this score will still appear but ranked lower">
            <div className="flex items-center gap-3">
              <input type="range" min={50} max={95} defaultValue={70} className="flex-1 accent-ai-500" />
              <span className="text-sm font-bold text-ai-700 w-12 text-center">70%</span>
            </div>
          </FormField>
          <div className="flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-xl">
            <div>
              <p className="text-sm font-semibold text-neutral-900">Require AI Match Explanation</p>
              <p className="text-xs text-neutral-500 mt-0.5">AI explains why each candidate matches or does not match</p>
            </div>
            <div className="px-3 py-1 bg-success-100 text-success-700 rounded-full text-xs font-semibold">Default: ON</div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepSimple({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex items-center justify-center min-h-[300px]">
      <div className="text-center max-w-sm">
        <div className="w-16 h-16 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Folder className="w-8 h-8 text-neutral-400" />
        </div>
        <h3 className="text-lg font-semibold text-neutral-900 mb-2">{title}</h3>
        <p className="text-neutral-500 text-sm">{desc}</p>
      </div>
    </div>
  );
}

function Step12({ jobTitle }: { jobTitle: string }) {
  const sections = [
    { label: 'Job Basics', status: 'complete', items: ['Senior Software Engineer', 'Engineering · Full-time', '3 openings · Remote'] },
    { label: 'Location', status: 'complete', items: ['San Francisco, CA, USA', 'Remote eligible'] },
    { label: 'Compensation', status: 'warning', items: ['$160k–$220k / year (USD)', 'Visibility: Internal Only'] },
    { label: 'Candidate Requirements', status: 'complete', items: ['5–10 years experience', '5 must-have skills', '3 preferred skills'] },
    { label: 'Job Description', status: 'warning', items: ['Job Quality: 76/100', 'Benefits section incomplete'] },
    { label: 'AI Hiring Blueprint', status: 'complete', items: ['3 success attributes', 'AI weighting: recommended', '2 knockout criteria'] },
    { label: 'Screening', status: 'info', items: ['Questionnaire: Standard', 'Assessments: not required'] },
    { label: 'Workflow', status: 'complete', items: ['Standard Engineering workflow', 'Recruiter + Hiring Manager assigned'] },
    { label: 'AI Matching', status: 'complete', items: ['AI Matching: Enabled', 'Min score: 70%', 'AI Apply: Accepted'] },
    { label: 'Documents', status: 'info', items: ['No documents required'] },
    { label: 'Publishing', status: 'warning', items: ['Not yet published', 'Schedule not set'] },
  ];

  const iconMap = { complete: CheckCircle, warning: AlertCircle, info: Info, error: XCircle };
  const colorMap = { complete: 'text-success-600', warning: 'text-warning-600', info: 'text-neutral-400', error: 'text-error-600' };
  const bgMap = { complete: 'border-success-200 bg-success-50', warning: 'border-warning-200 bg-warning-50', info: 'border-neutral-200 bg-neutral-50', error: 'border-error-200 bg-error-50' };

  return (
    <div className="space-y-5">
      <div className="p-4 bg-gradient-to-r from-primary-50 to-secondary-50 border border-primary-200 rounded-xl flex items-start gap-3">
        <CheckSquare className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-neutral-900">Review: <span className="text-primary-700">{jobTitle || 'Untitled Job'}</span></p>
          <p className="text-sm text-neutral-600 mt-0.5">Review all sections before submitting. You can click any section to jump back and edit.</p>
        </div>
      </div>

      <div className="p-4 bg-warning-50 border border-warning-200 rounded-xl">
        <p className="text-sm font-semibold text-warning-800 mb-2">2 warnings to review</p>
        <ul className="space-y-1">
          <li className="text-xs text-warning-700 flex items-center gap-2"><AlertCircle className="w-3.5 h-3.5" />Salary visibility is set to Internal Only — candidates will not see compensation</li>
          <li className="text-xs text-warning-700 flex items-center gap-2"><AlertCircle className="w-3.5 h-3.5" />Publishing is not yet configured — job will save as Unpublished</li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {sections.map(s => {
          const Icon = iconMap[s.status as keyof typeof iconMap];
          return (
            <div key={s.label} className={`p-4 border rounded-xl ${bgMap[s.status as keyof typeof bgMap]}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-neutral-900">{s.label}</span>
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${colorMap[s.status as keyof typeof colorMap]}`} />
                  <button className="text-xs text-primary-600 hover:text-primary-700 font-medium">Edit</button>
                </div>
              </div>
              {s.items.map(item => <p key={item} className="text-xs text-neutral-600">{item}</p>)}
            </div>
          );
        })}
      </div>

      <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xl">
        <h4 className="text-sm font-semibold text-neutral-900 mb-3">Approval</h4>
        <p className="text-xs text-neutral-600">An approval workflow is configured for this organization. Submitting will send this job to the approver queue.</p>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-warning-100 border border-warning-200 rounded-lg text-xs text-warning-700 font-medium">
            <Clock className="w-3.5 h-3.5" />
            Pending with: Marcus Liu (Hiring Manager)
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Submission success screen ─────────────────────────────────────────────────

const CONFETTI_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#22c55e', '#f59e0b', '#ec4899', '#a78bfa', '#34d399'];

function SubmissionSuccess({ jobTitle, onViewJob, onNewJob }: { jobTitle: string; onViewJob: () => void; onNewJob: () => void }) {
  const confetti = useMemo(() => (
    Array.from({ length: 56 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 55}%`,
      size: 6 + Math.random() * 8,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: Math.random() * 1.2,
      duration: 1.8 + Math.random() * 1.4,
      rotation: Math.random() * 360,
      isRect: Math.random() > 0.5,
    }))
  ), []);

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-hidden flex flex-col items-center justify-center">
      {/* animated gradient glow behind content */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary-50/60 via-white to-white pointer-events-none" />

      {/* confetti layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <style>{`
          @keyframes confetti-fall {
            0% { transform: translateY(-30px) rotate(0deg); opacity: 1; }
            80% { opacity: 1; }
            100% { transform: translateY(120px) rotate(var(--r)); opacity: 0; }
          }
        `}</style>
        {confetti.map(p => (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.isRect ? p.size * 0.45 : p.size,
              backgroundColor: p.color,
              borderRadius: p.isRect ? 2 : '50%',
              '--r': `${p.rotation}deg`,
              animation: `confetti-fall ${p.duration}s ${p.delay}s ease-in forwards`,
              opacity: 0,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* main card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center max-w-lg w-full mx-4"
      >
        {/* animated checkmark ring */}
        <div className="relative mb-7">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center shadow-xl shadow-primary-300/40">
            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.25, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <CheckCircle className="w-12 h-12 text-white" />
            </motion.div>
          </div>
          {/* pulse rings */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0.6 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{ delay: 0.3, duration: 1.1, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full bg-primary-300/40"
          />
          <motion.div
            initial={{ scale: 0.8, opacity: 0.4 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ delay: 0.5, duration: 1.3, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full bg-primary-200/30"
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-500 mb-2">Submitted for Approval</p>
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">
            {jobTitle || 'Your job'} is on its way!
          </h1>
          <p className="text-neutral-500 text-base mb-1">Successfully submitted and awaiting review.</p>

          <div className="inline-flex items-center gap-2 mt-3 px-3.5 py-1.5 bg-neutral-100 rounded-full text-sm font-mono text-neutral-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-warning-400 animate-pulse" />
            JOB-2426 · Pending Approval
          </div>
        </motion.div>

        {/* what happens next */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mt-8 w-full bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm text-left"
        >
          <p className="text-sm font-semibold text-neutral-900 mb-4">What happens next</p>
          <div className="space-y-4">
            {[
              {
                icon: Clock,
                color: 'bg-warning-100 text-warning-700',
                title: 'Approval in progress',
                desc: 'Marcus Liu (Hiring Manager) will review your job posting — usually within 24 hours.',
              },
              {
                icon: Mail,
                color: 'bg-primary-100 text-primary-700',
                title: "You'll be notified",
                desc: "An email lands in your inbox the moment it's approved, or if any changes are requested.",
              },
              {
                icon: Globe,
                color: 'bg-success-100 text-success-700',
                title: 'Auto-publish on approval',
                desc: 'Once approved, the job goes live on all configured channels and AI matching activates.',
              },
            ].map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={i} className="flex items-start gap-3.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${step.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-neutral-800">{step.title}</p>
                    <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.45 }}
          className="flex items-center gap-3 mt-6 w-full"
        >
          <button
            onClick={onViewJob}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-md shadow-primary-200"
          >
            <ExternalLink className="w-4 h-4" />
            View Job
          </button>
          <button
            onClick={onNewJob}
            className="flex-1 px-6 py-3 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 rounded-xl font-semibold text-sm transition-colors"
          >
            Back to Jobs
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}

// ── Main wizard ──────────────────────────────────────────────────────────────

export function JobCreate() {
  const navigate = useNavigate();
  const [entryMode, setEntryMode] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [jobTitle, setJobTitle] = useState('');
  const [savedAt] = useState('Saved just now');
  const [dismissedHints, setDismissedHints] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitForApproval = () => {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 1800);
  };

  const hints = aiHints.filter(h => h.step === currentStep && !dismissedHints.has(aiHints.indexOf(h)));

  const stepContent: Record<number, React.ReactNode> = {
    1: <Step1 />,
    2: <Step2 />,
    3: <Step3 />,
    4: <Step4 />,
    5: <Step5 />,
    6: <Step6 />,
    7: <Step7 />,
    8: <Step8 />,
    9: <Step9 />,
    10: <StepSimple title="Documents & Joining Configuration" desc="Select document categories and joining form templates from master data. Document requirements will be presented to candidates during the offer stage." />,
    11: <StepSimple title="Publishing & Visibility" desc="Control where and when this job is visible. You can publish to your candidate portal, external job boards, and configured integration channels." />,
    12: <Step12 jobTitle={jobTitle} />,
  };

  if (submitted) {
    return (
      <SubmissionSuccess
        jobTitle={jobTitle || 'Senior Software Engineer'}
        onViewJob={() => navigate('/jobs/1')}
        onNewJob={() => navigate('/jobs')}
      />
    );
  }

  if (!entryMode) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
          <div className="p-7 border-b border-neutral-100">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-neutral-900">Create New Job</h2>
                <p className="text-sm text-neutral-500 mt-0.5">How would you like to get started?</p>
              </div>
              <button onClick={() => navigate('/jobs')} className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-neutral-500" />
              </button>
            </div>
          </div>
          <div className="p-7 grid grid-cols-1 gap-3">
            {entryOptions.map(opt => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  onClick={() => setEntryMode(opt.id)}
                  className={`flex items-center gap-4 p-4 border-2 rounded-xl text-left transition-all hover:shadow-md ${opt.color}`}
                >
                  <div className="w-10 h-10 bg-white/80 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Icon className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-900">{opt.label}</span>
                      {'badge' in opt && opt.badge && (
                        <span className="px-2 py-0.5 bg-ai-100 text-ai-700 rounded-full text-xs font-semibold">{opt.badge}</span>
                      )}
                    </div>
                    <p className="text-sm text-neutral-500 mt-0.5">{opt.desc}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-neutral-400 flex-shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-neutral-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-neutral-200 px-6 py-3.5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/jobs')} className="flex items-center gap-2 text-neutral-500 hover:text-neutral-900 transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" />
            Jobs
          </button>
          <div className="h-5 w-px bg-neutral-200" />
          <input
            value={jobTitle}
            onChange={e => setJobTitle(e.target.value)}
            placeholder="Untitled Job..."
            className="text-base font-semibold text-neutral-900 border-none outline-none bg-transparent min-w-48 placeholder:text-neutral-400"
          />
          <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs font-medium">Draft</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-400 flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-success-500" />
            {savedAt}
          </span>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 rounded-lg text-sm font-medium transition-colors">
            <Save className="w-4 h-4" />
            Save & Exit
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Step Sidebar */}
        <div className="w-64 bg-white border-r border-neutral-200 overflow-y-auto flex-shrink-0">
          <div className="p-4">
            {steps.map(step => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isDone = currentStep > step.id;
              return (
                <button
                  key={step.id}
                  onClick={() => setCurrentStep(step.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl mb-1 text-left transition-all ${
                    isActive ? 'bg-primary-50 border border-primary-200' : isDone ? 'hover:bg-neutral-50' : 'hover:bg-neutral-50 opacity-70'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition-colors ${
                    isDone ? 'bg-success-500 text-white' : isActive ? 'bg-primary-600 text-white' : 'bg-neutral-200 text-neutral-500'
                  }`}>
                    {isDone ? <CheckCircle className="w-4 h-4" /> : step.id}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${isActive ? 'text-primary-700' : isDone ? 'text-neutral-700' : 'text-neutral-600'}`}>{step.label}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">{step.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-8 py-8">
            {/* Step Header */}
            <div className="mb-6">
              <div className="flex items-center gap-2 text-xs text-neutral-400 mb-2">
                <span>Step {currentStep} of {steps.length}</span>
                <span>·</span>
                <span>{steps[currentStep - 1].desc}</span>
              </div>
              <h2 className="text-2xl font-bold text-neutral-900">{steps[currentStep - 1].label}</h2>
            </div>

            {/* AI Hints */}
            {hints.length > 0 && (
              <div className="space-y-2 mb-5">
                {hints.map((h, i) => (
                  <AIHint key={i} text={h.text} onDismiss={() => setDismissedHints(p => new Set(p).add(aiHints.indexOf(h)))} />
                ))}
              </div>
            )}

            {/* Step Content */}
            {stepContent[currentStep]}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-neutral-200">
              <button
                onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                disabled={currentStep === 1}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-neutral-300 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed text-neutral-700 rounded-lg font-medium text-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <div className="flex items-center gap-2">
                {currentStep === 12 ? (
                  <>
                    <button className="px-5 py-2.5 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                      Save Draft
                    </button>
                    <button
                      onClick={handleSubmitForApproval}
                      disabled={submitting}
                      className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-75 disabled:cursor-not-allowed text-white rounded-lg font-semibold text-sm transition-colors shadow-sm min-w-[180px] justify-center"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Submitting…
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          Submit for Approval
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setCurrentStep(Math.min(12, currentStep + 1))}
                    className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold text-sm transition-colors shadow-sm"
                  >
                    Continue
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Fix missing import
function Eye({ className }: { className?: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>;
}

function XCircle({ className }: { className?: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>;
}
