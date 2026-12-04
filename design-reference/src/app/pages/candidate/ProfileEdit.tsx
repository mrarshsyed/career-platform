import { useState, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowLeft,
  User,
  Briefcase,
  GraduationCap,
  Target,
  Award,
  Compass,
  TrendingUp,
  Camera,
  X,
  Plus,
  ChevronDown,
  ChevronUp,
  Save,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type Section =
  | 'personal'
  | 'experience'
  | 'education'
  | 'skills'
  | 'languages'
  | 'preferences'
  | 'direction';

interface ExperienceEntry {
  id: string;
  company: string;
  title: string;
  type: string;
  location: string;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
  current: boolean;
  description: string;
  achievements: string;
  skills: string[];
  expanded: boolean;
}

interface EducationEntry {
  id: string;
  institution: string;
  level: string;
  degree: string;
  field: string;
  country: string;
  startYear: string;
  gradYear: string;
  gpa: string;
  expanded: boolean;
}

interface Language {
  id: string;
  language: string;
  proficiency: string;
}

interface Certification {
  id: string;
  name: string;
  organization: string;
  issueMonth: string;
  issueYear: string;
  expiryMonth: string;
  expiryYear: string;
  url: string;
}

// ─── Nav Items ────────────────────────────────────────────────────────────────

const NAV_ITEMS: { id: Section; label: string; Icon: React.ElementType }[] = [
  { id: 'personal', label: 'Personal Info', Icon: User },
  { id: 'experience', label: 'Experience', Icon: Briefcase },
  { id: 'education', label: 'Education', Icon: GraduationCap },
  { id: 'skills', label: 'Skills', Icon: Target },
  { id: 'languages', label: 'Languages & Certs', Icon: Award },
  { id: 'preferences', label: 'Career Preferences', Icon: Compass },
  { id: 'direction', label: 'Career Direction', Icon: TrendingUp },
];

const SECTION_LABELS: Record<Section, string> = {
  personal: 'Personal Info',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  languages: 'Languages & Certifications',
  preferences: 'Career Preferences',
  direction: 'Career Direction',
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const YEARS = Array.from({ length: 30 }, (_, i) => String(2024 - i));

const SKILL_SUGGESTIONS = [
  'React', 'TypeScript', 'Python', 'Node.js', 'AWS', 'PostgreSQL',
  'Docker', 'Kubernetes', 'GraphQL', 'Terraform', 'Kafka', 'gRPC',
  'Go', 'Rust', 'Vue.js', 'Angular', 'MongoDB', 'Redis',
];

// ─── Sub-components ────────────────────────────────────────────────────────────

function SectionHeader({
  title,
  onSave,
  onCancel,
}: {
  title: string;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-xl font-semibold text-neutral-900">{title}</h2>
      <div className="flex items-center gap-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>
    </div>
  );
}

function StickyFooter({ onSave }: { onSave: () => void }) {
  return (
    <div className="sticky bottom-0 mt-8 -mx-8 px-8 py-4 bg-white border-t border-neutral-200 flex items-center justify-between">
      <span className="text-sm text-neutral-500 flex items-center gap-1.5">
        <Check className="w-4 h-4 text-success-500" />
        Saved 2 minutes ago
      </span>
      <button
        onClick={onSave}
        className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
      >
        <Save className="w-4 h-4" />
        Save Changes
      </button>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  readOnly = false,
  placeholder = '',
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  readOnly?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange?.(e.target.value)}
        readOnly={readOnly}
        placeholder={placeholder}
        className={`px-3 py-2.5 text-sm border rounded-lg outline-none transition-colors ${
          readOnly
            ? 'bg-neutral-100 text-neutral-500 border-neutral-200 cursor-default'
            : 'bg-white text-neutral-900 border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100'
        }`}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 appearance-none"
      >
        {options.map(o => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

// ─── Personal Info Section ────────────────────────────────────────────────────

function PersonalInfoSection() {
  const [firstName, setFirstName] = useState('Sarah');
  const [lastName, setLastName] = useState('Chen');
  const [headline, setHeadline] = useState('Senior Software Engineer');
  const [phone, setPhone] = useState('+1 555-0123');
  const [countryCode, setCountryCode] = useState('+1');
  const [country, setCountry] = useState('United States');
  const [city, setCity] = useState('San Francisco');
  const [jobTitle, setJobTitle] = useState('Senior Software Engineer');
  const [company, setCompany] = useState('Stripe');
  const [yearsExp, setYearsExp] = useState('7');
  const [showOptional, setShowOptional] = useState(false);
  const [nationality, setNationality] = useState('American');
  const [dob, setDob] = useState('');
  const [dismissedAI, setDismissedAI] = useState(false);

  return (
    <div className="space-y-8">
      {/* Profile Photo */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-2xl font-bold">
          SC
        </div>
        <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors">
          <Camera className="w-4 h-4" />
          Upload Photo
        </button>
        <button className="text-sm text-neutral-500 hover:text-error-600 transition-colors">
          Remove photo
        </button>
      </div>

      {/* AI Suggestion Card */}
      {!dismissedAI && (
        <div className="flex items-start gap-3 p-4 bg-warning-50 border border-warning-200 rounded-xl">
          <AlertTriangle className="w-4 h-4 text-warning-600 shrink-0 mt-0.5" />
          <p className="text-sm text-warning-800 flex-1">
            Add a professional headline that includes your specialization
          </p>
          <button
            onClick={() => setDismissedAI(true)}
            className="text-warning-400 hover:text-warning-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid Fields */}
      <div className="grid grid-cols-2 gap-4">
        <InputField label="First Name" value={firstName} onChange={setFirstName} />
        <InputField label="Last Name" value={lastName} onChange={setLastName} />
      </div>
      <InputField
        label="Professional Headline"
        value={headline}
        onChange={setHeadline}
        placeholder="e.g. Senior Software Engineer specializing in distributed systems"
      />
      <div className="grid grid-cols-2 gap-4">
        <InputField label="Email" value="sarah.chen@email.com" readOnly />
        <InputField label="Phone" value={phone} onChange={setPhone} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Country Code"
          value={countryCode}
          onChange={setCountryCode}
          options={['+1', '+44', '+49', '+33', '+81', '+86', '+91']}
        />
        <SelectField
          label="Current Country"
          value={country}
          onChange={setCountry}
          options={['United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Australia']}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <InputField label="City" value={city} onChange={setCity} />
        <InputField label="Current Job Title" value={jobTitle} onChange={setJobTitle} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <InputField label="Current Company" value={company} onChange={setCompany} />
        <InputField label="Total Years Experience" value={yearsExp} onChange={setYearsExp} type="number" />
      </div>

      {/* Optional Fields Toggle */}
      <div>
        <button
          onClick={() => setShowOptional(v => !v)}
          className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
        >
          {showOptional ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showOptional ? 'Hide Optional Fields' : 'Show Optional Fields'}
        </button>
        {showOptional && (
          <div className="mt-4 grid grid-cols-2 gap-4 p-4 bg-neutral-50 rounded-xl border border-neutral-200">
            <InputField label="Nationality" value={nationality} onChange={setNationality} />
            <InputField label="Date of Birth" value={dob} onChange={setDob} type="date" />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Experience Section ───────────────────────────────────────────────────────

const INITIAL_EXPERIENCES: ExperienceEntry[] = [
  {
    id: '1',
    company: 'Stripe',
    title: 'Senior Software Engineer',
    type: 'Full-time',
    location: 'San Francisco, CA',
    startMonth: 'March',
    startYear: '2021',
    endMonth: '',
    endYear: '',
    current: true,
    description: 'Leading backend infrastructure improvements and payment processing systems.',
    achievements: 'Reduced payment latency by 40%. Led team of 5 engineers.',
    skills: ['Python', 'TypeScript', 'PostgreSQL', 'AWS'],
    expanded: false,
  },
  {
    id: '2',
    company: 'Linear',
    title: 'Software Engineer',
    type: 'Full-time',
    location: 'San Francisco, CA',
    startMonth: 'June',
    startYear: '2018',
    endMonth: 'February',
    endYear: '2021',
    current: false,
    description: 'Worked on core product features and developer tooling.',
    achievements: 'Shipped 15+ major features. Improved build times by 60%.',
    skills: ['React', 'Node.js', 'GraphQL'],
    expanded: false,
  },
  {
    id: '3',
    company: 'TechStartup Inc',
    title: 'Junior Developer',
    type: 'Full-time',
    location: 'San Jose, CA',
    startMonth: 'July',
    startYear: '2016',
    endMonth: 'May',
    endYear: '2018',
    current: false,
    description: 'Full-stack development for B2B SaaS product.',
    achievements: '',
    skills: ['JavaScript', 'React', 'MySQL'],
    expanded: false,
  },
];

function ExperienceSection() {
  const [experiences, setExperiences] = useState<ExperienceEntry[]>(INITIAL_EXPERIENCES);
  const [skillInput, setSkillInput] = useState<Record<string, string>>({});

  const toggle = (id: string) =>
    setExperiences(prev =>
      prev.map(e => (e.id === id ? { ...e, expanded: !e.expanded } : e))
    );

  const update = (id: string, field: keyof ExperienceEntry, value: unknown) =>
    setExperiences(prev =>
      prev.map(e => (e.id === id ? { ...e, [field]: value } : e))
    );

  const addSkill = (id: string, skill: string) => {
    if (!skill.trim()) return;
    setExperiences(prev =>
      prev.map(e =>
        e.id === id
          ? { ...e, skills: e.skills.includes(skill.trim()) ? e.skills : [...e.skills, skill.trim()] }
          : e
      )
    );
    setSkillInput(prev => ({ ...prev, [id]: '' }));
  };

  const removeSkill = (id: string, skill: string) =>
    setExperiences(prev =>
      prev.map(e =>
        e.id === id ? { ...e, skills: e.skills.filter(s => s !== skill) } : e
      )
    );

  const addNew = () => {
    const id = String(Date.now());
    setExperiences(prev => [
      ...prev,
      {
        id,
        company: '',
        title: '',
        type: 'Full-time',
        location: '',
        startMonth: '',
        startYear: '',
        endMonth: '',
        endYear: '',
        current: false,
        description: '',
        achievements: '',
        skills: [],
        expanded: true,
      },
    ]);
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Drag to reorder</p>
      {experiences.map(exp => (
        <div key={exp.id} className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          {/* Collapsed Header */}
          <div
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-neutral-50 transition-colors"
            onClick={() => toggle(exp.id)}
          >
            <div>
              <p className="text-sm font-semibold text-neutral-900">
                {exp.title || 'New Experience'}{exp.company ? ` · ${exp.company}` : ''}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {exp.startYear ? `${exp.startYear} – ${exp.current ? 'Present' : exp.endYear || ''}` : 'Date not set'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-primary-600 font-medium">Edit</span>
              {exp.expanded ? (
                <ChevronUp className="w-4 h-4 text-neutral-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-400" />
              )}
            </div>
          </div>

          {/* Expanded Form */}
          {exp.expanded && (
            <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Company"
                  value={exp.company}
                  onChange={v => update(exp.id, 'company', v)}
                />
                <InputField
                  label="Job Title"
                  value={exp.title}
                  onChange={v => update(exp.id, 'title', v)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label="Employment Type"
                  value={exp.type}
                  onChange={v => update(exp.id, 'type', v)}
                  options={['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance']}
                />
                <InputField
                  label="Location"
                  value={exp.location}
                  onChange={v => update(exp.id, 'location', v)}
                />
              </div>
              <div className="grid grid-cols-4 gap-3">
                <SelectField
                  label="Start Month"
                  value={exp.startMonth}
                  onChange={v => update(exp.id, 'startMonth', v)}
                  options={['', ...MONTHS]}
                />
                <SelectField
                  label="Start Year"
                  value={exp.startYear}
                  onChange={v => update(exp.id, 'startYear', v)}
                  options={['', ...YEARS]}
                />
                <SelectField
                  label="End Month"
                  value={exp.endMonth}
                  onChange={v => update(exp.id, 'endMonth', v)}
                  options={['', ...MONTHS]}
                />
                <SelectField
                  label="End Year"
                  value={exp.endYear}
                  onChange={v => update(exp.id, 'endYear', v)}
                  options={['', ...YEARS]}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={exp.current}
                  onChange={e => update(exp.id, 'current', e.target.checked)}
                  className="w-4 h-4 accent-primary-600"
                />
                Currently working here
              </label>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-neutral-700">
                  Description
                  <span className="ml-2 text-xs font-normal text-neutral-400">300 chars</span>
                </label>
                <textarea
                  value={exp.description}
                  onChange={e => update(exp.id, 'description', e.target.value)}
                  maxLength={300}
                  rows={3}
                  className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-neutral-700">Achievements</label>
                <textarea
                  value={exp.achievements}
                  onChange={e => update(exp.id, 'achievements', e.target.value)}
                  rows={2}
                  className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white text-neutral-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none"
                  placeholder="e.g. Reduced latency by 40%, Led team of 5 engineers"
                />
              </div>
              {/* Skills Tag Input */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-neutral-700">Skills Used</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {exp.skills.map(skill => (
                    <span
                      key={skill}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-primary-50 text-primary-700 rounded-full"
                    >
                      {skill}
                      <button onClick={() => removeSkill(exp.id, skill)} className="hover:text-primary-900">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput[exp.id] || ''}
                    onChange={e => setSkillInput(prev => ({ ...prev, [exp.id]: e.target.value }))}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(exp.id, skillInput[exp.id] || '');
                      }
                    }}
                    placeholder="Add skill, press Enter"
                    className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  />
                  <button
                    onClick={() => addSkill(exp.id, skillInput[exp.id] || '')}
                    className="px-3 py-2 text-sm font-medium text-primary-600 border border-primary-300 rounded-lg hover:bg-primary-50 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Add New */}
      <button
        onClick={addNew}
        className="w-full py-3 border-2 border-dashed border-neutral-300 rounded-xl text-sm font-medium text-neutral-600 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add New Experience
      </button>
    </div>
  );
}

// ─── Education Section ────────────────────────────────────────────────────────

const INITIAL_EDUCATIONS: EducationEntry[] = [
  {
    id: '1',
    institution: 'Stanford University',
    level: "Master's",
    degree: 'MSc Computer Science',
    field: 'Computer Science',
    country: 'United States',
    startYear: '2016',
    gradYear: '2018',
    gpa: '3.9',
    expanded: false,
  },
  {
    id: '2',
    institution: 'UC Berkeley',
    level: "Bachelor's",
    degree: 'BSc Computer Science',
    field: 'Computer Science',
    country: 'United States',
    startYear: '2012',
    gradYear: '2016',
    gpa: '3.8',
    expanded: false,
  },
];

function EducationSection() {
  const [educations, setEducations] = useState<EducationEntry[]>(INITIAL_EDUCATIONS);

  const toggle = (id: string) =>
    setEducations(prev =>
      prev.map(e => (e.id === id ? { ...e, expanded: !e.expanded } : e))
    );

  const update = (id: string, field: keyof EducationEntry, value: string) =>
    setEducations(prev =>
      prev.map(e => (e.id === id ? { ...e, [field]: value } : e))
    );

  const addNew = () => {
    setEducations(prev => [
      ...prev,
      {
        id: String(Date.now()),
        institution: '',
        level: "Bachelor's",
        degree: '',
        field: '',
        country: 'United States',
        startYear: '',
        gradYear: '',
        gpa: '',
        expanded: true,
      },
    ]);
  };

  return (
    <div className="space-y-4">
      {educations.map(edu => (
        <div key={edu.id} className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div
            className="flex items-center justify-between p-4 cursor-pointer hover:bg-neutral-50 transition-colors"
            onClick={() => toggle(edu.id)}
          >
            <div>
              <p className="text-sm font-semibold text-neutral-900">
                {edu.degree || 'New Education'} · {edu.institution || 'Institution'}
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                {edu.startYear && edu.gradYear ? `${edu.startYear} – ${edu.gradYear}` : 'Dates not set'}
              </p>
            </div>
            {edu.expanded ? (
              <ChevronUp className="w-4 h-4 text-neutral-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-400" />
            )}
          </div>
          {edu.expanded && (
            <div className="px-4 pb-4 pt-2 border-t border-neutral-100 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Institution"
                  value={edu.institution}
                  onChange={v => update(edu.id, 'institution', v)}
                />
                <SelectField
                  label="Level"
                  value={edu.level}
                  onChange={v => update(edu.id, 'level', v)}
                  options={["High School", "Associate's", "Bachelor's", "Master's", "PhD", "Other"]}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="Degree"
                  value={edu.degree}
                  onChange={v => update(edu.id, 'degree', v)}
                />
                <InputField
                  label="Field of Study"
                  value={edu.field}
                  onChange={v => update(edu.id, 'field', v)}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <SelectField
                  label="Country"
                  value={edu.country}
                  onChange={v => update(edu.id, 'country', v)}
                  options={['United States', 'Canada', 'United Kingdom', 'Germany', 'Australia', 'Other']}
                />
                <SelectField
                  label="Start Year"
                  value={edu.startYear}
                  onChange={v => update(edu.id, 'startYear', v)}
                  options={['', ...YEARS]}
                />
                <SelectField
                  label="Graduation Year"
                  value={edu.gradYear}
                  onChange={v => update(edu.id, 'gradYear', v)}
                  options={['', ...YEARS]}
                />
              </div>
              <div className="w-1/3">
                <InputField
                  label="GPA (optional)"
                  value={edu.gpa}
                  onChange={v => update(edu.id, 'gpa', v)}
                  placeholder="e.g. 3.8"
                />
              </div>
            </div>
          )}
        </div>
      ))}
      <button
        onClick={addNew}
        className="w-full py-3 border-2 border-dashed border-neutral-300 rounded-xl text-sm font-medium text-neutral-600 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Education
      </button>
    </div>
  );
}

// ─── Skills Section ───────────────────────────────────────────────────────────

const CONFIRMED_SKILLS = [
  'Python', 'TypeScript', 'React', 'Node.js', 'AWS', 'PostgreSQL',
  'Docker', 'Kubernetes', 'GraphQL', 'REST APIs', 'System Design', 'Redis', 'CI/CD', 'Leadership',
];

const AI_SUGGESTED = ['Terraform', 'Kafka', 'gRPC', 'Go'];

function SkillsSection() {
  const [skills, setSkills] = useState<string[]>(CONFIRMED_SKILLS);
  const [skillInput, setSkillInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [aiSuggested, setAiSuggested] = useState<string[]>(AI_SUGGESTED);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredSuggestions = SKILL_SUGGESTIONS.filter(
    s => s.toLowerCase().includes(skillInput.toLowerCase()) && !skills.includes(s)
  );

  const removeSkill = (skill: string) => {
    setSkills(prev => prev.filter(s => s !== skill));
    setToast(skill);
    setTimeout(() => setToast(null), 3000);
  };

  const undoRemove = (skill: string) => {
    setSkills(prev => [...prev, skill]);
    setToast(null);
  };

  const addSkill = (skill: string) => {
    if (!skill.trim() || skills.includes(skill.trim())) return;
    setSkills(prev => [...prev, skill.trim()]);
    setSkillInput('');
    setShowSuggestions(false);
  };

  const addFromAI = (skill: string) => {
    addSkill(skill);
    setAiSuggested(prev => prev.filter(s => s !== skill));
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="flex items-center justify-between p-3 bg-neutral-800 text-white text-sm rounded-xl">
          <span>"{toast}" removed</span>
          <button onClick={() => undoRemove(toast)} className="text-primary-300 hover:text-primary-200 font-medium ml-4">
            Undo
          </button>
        </div>
      )}

      {/* Confirmed Skills */}
      <div>
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">Confirmed Skills ({skills.length})</h3>
        <div className="flex flex-wrap gap-2">
          {skills.map(skill => (
            <span
              key={skill}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-primary-50 text-primary-700 border border-primary-200 rounded-full"
            >
              {skill}
              <button onClick={() => removeSkill(skill)} className="hover:text-primary-900">
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Add Skill */}
      <div className="relative">
        <label className="text-sm font-medium text-neutral-700 mb-1.5 block">Add Skill</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={skillInput}
              onChange={e => {
                setSkillInput(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Type a skill name..."
              className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-xl shadow-lg z-10 py-1 max-h-48 overflow-y-auto">
                {filteredSuggestions.map(s => (
                  <button
                    key={s}
                    onMouseDown={() => addSkill(s)}
                    className="w-full text-left px-3 py-2 text-sm text-neutral-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => addSkill(skillInput)}
            className="px-4 py-2.5 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Add
          </button>
        </div>
      </div>

      {/* AI Suggested */}
      {aiSuggested.length > 0 && (
        <div className="p-4 bg-ai-50 border border-ai-200 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-ai-600" />
            <h3 className="text-sm font-semibold text-ai-700">AI Suggested Skills</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {aiSuggested.map(skill => (
              <span
                key={skill}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-white text-ai-700 border border-ai-300 rounded-full"
              >
                {skill}
                <button
                  onClick={() => addFromAI(skill)}
                  className="text-ai-500 hover:text-ai-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-neutral-500">
        Proficiency levels can be set after adding skills
      </p>
    </div>
  );
}

// ─── Languages & Certs Section ────────────────────────────────────────────────

function LanguagesSection() {
  const [languages, setLanguages] = useState<Language[]>([
    { id: '1', language: 'English', proficiency: 'Native' },
    { id: '2', language: 'Spanish', proficiency: 'Conversational' },
  ]);

  const [certs, setCerts] = useState<Certification[]>([
    {
      id: '1',
      name: 'AWS Solutions Architect Associate',
      organization: 'Amazon Web Services',
      issueMonth: 'March',
      issueYear: '2022',
      expiryMonth: 'March',
      expiryYear: '2025',
      url: 'https://aws.amazon.com/certification',
    },
  ]);

  const updateLang = (id: string, field: keyof Language, value: string) =>
    setLanguages(prev => prev.map(l => (l.id === id ? { ...l, [field]: value } : l)));

  const removeLang = (id: string) => setLanguages(prev => prev.filter(l => l.id !== id));

  const addLang = () =>
    setLanguages(prev => [
      ...prev,
      { id: String(Date.now()), language: '', proficiency: 'Conversational' },
    ]);

  const updateCert = (id: string, field: keyof Certification, value: string) =>
    setCerts(prev => prev.map(c => (c.id === id ? { ...c, [field]: value } : c)));

  const addCert = () =>
    setCerts(prev => [
      ...prev,
      {
        id: String(Date.now()),
        name: '',
        organization: '',
        issueMonth: '',
        issueYear: '',
        expiryMonth: '',
        expiryYear: '',
        url: '',
      },
    ]);

  const LANGUAGE_OPTIONS = ['English', 'Spanish', 'French', 'German', 'Mandarin', 'Japanese', 'Portuguese', 'Arabic'];
  const PROFICIENCY_OPTIONS = ['Native', 'Fluent', 'Advanced', 'Conversational', 'Basic'];

  return (
    <div className="space-y-8">
      {/* Languages */}
      <div>
        <h3 className="text-base font-semibold text-neutral-800 mb-4">Languages</h3>
        <div className="space-y-3">
          {languages.map(lang => (
            <div key={lang.id} className="flex items-center gap-3 p-3 bg-white border border-neutral-200 rounded-xl">
              <div className="flex-1 grid grid-cols-2 gap-3">
                <SelectField
                  label="Language"
                  value={lang.language}
                  onChange={v => updateLang(lang.id, 'language', v)}
                  options={['', ...LANGUAGE_OPTIONS]}
                />
                <SelectField
                  label="Proficiency"
                  value={lang.proficiency}
                  onChange={v => updateLang(lang.id, 'proficiency', v)}
                  options={PROFICIENCY_OPTIONS}
                />
              </div>
              <button
                onClick={() => removeLang(lang.id)}
                className="text-neutral-400 hover:text-error-600 transition-colors mt-5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addLang}
          className="mt-3 flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Language
        </button>
      </div>

      {/* Certifications */}
      <div>
        <h3 className="text-base font-semibold text-neutral-800 mb-4">Certifications</h3>
        <div className="space-y-4">
          {certs.map(cert => (
            <div key={cert.id} className="p-4 bg-white border border-neutral-200 rounded-xl space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 grid grid-cols-2 gap-3">
                  <InputField
                    label="Certification Name"
                    value={cert.name}
                    onChange={v => updateCert(cert.id, 'name', v)}
                  />
                  <InputField
                    label="Issuing Organization"
                    value={cert.organization}
                    onChange={v => updateCert(cert.id, 'organization', v)}
                  />
                </div>
                <button
                  onClick={() => setCerts(prev => prev.filter(c => c.id !== cert.id))}
                  className="ml-3 text-neutral-400 hover:text-error-600 transition-colors mt-6"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <SelectField
                  label="Issue Month"
                  value={cert.issueMonth}
                  onChange={v => updateCert(cert.id, 'issueMonth', v)}
                  options={['', ...MONTHS]}
                />
                <SelectField
                  label="Issue Year"
                  value={cert.issueYear}
                  onChange={v => updateCert(cert.id, 'issueYear', v)}
                  options={['', ...YEARS]}
                />
                <SelectField
                  label="Expiry Month (opt)"
                  value={cert.expiryMonth}
                  onChange={v => updateCert(cert.id, 'expiryMonth', v)}
                  options={['', ...MONTHS]}
                />
                <SelectField
                  label="Expiry Year (opt)"
                  value={cert.expiryYear}
                  onChange={v => updateCert(cert.id, 'expiryYear', v)}
                  options={['', ...YEARS]}
                />
              </div>
              <InputField
                label="Credential URL (optional)"
                value={cert.url}
                onChange={v => updateCert(cert.id, 'url', v)}
                placeholder="https://..."
              />
            </div>
          ))}
        </div>
        <button
          onClick={addCert}
          className="mt-4 w-full py-3 border-2 border-dashed border-neutral-300 rounded-xl text-sm font-medium text-neutral-600 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Certification
        </button>
      </div>
    </div>
  );
}

// ─── Career Preferences Section ───────────────────────────────────────────────

type SearchStatus = 'actively' | 'open' | 'exploring' | 'not';
type WorkPref = 'Remote' | 'Hybrid' | 'Onsite';
type EmpType = 'Full-Time' | 'Part-Time' | 'Contract';

function PreferencesSection() {
  const [status, setStatus] = useState<SearchStatus>('open');
  const [desiredRoles, setDesiredRoles] = useState(['Senior Software Engineer', 'Principal Engineer']);
  const [roleInput, setRoleInput] = useState('');
  const [workPrefs, setWorkPrefs] = useState<WorkPref[]>(['Remote', 'Hybrid']);
  const [empTypes, setEmpTypes] = useState<EmpType[]>(['Full-Time']);
  const [minSalary, setMinSalary] = useState('180000');
  const [prefSalary, setPrefSalary] = useState('200000');
  const [noticePeriod, setNoticePeriod] = useState('4 Weeks');
  const [availableFrom, setAvailableFrom] = useState('');
  const [willingToRelocate, setWillingToRelocate] = useState(false);
  const [openToIntl, setOpenToIntl] = useState(true);
  const [showSalary, setShowSalary] = useState(true);

  const SEARCH_STATUSES: { id: SearchStatus; label: string }[] = [
    { id: 'actively', label: 'Actively Looking' },
    { id: 'open', label: 'Open to Opportunities' },
    { id: 'exploring', label: 'Exploring' },
    { id: 'not', label: 'Not Looking' },
  ];

  const WORK_PREFS: WorkPref[] = ['Remote', 'Hybrid', 'Onsite'];
  const EMP_TYPES: EmpType[] = ['Full-Time', 'Part-Time', 'Contract'];

  const toggleWorkPref = (pref: WorkPref) =>
    setWorkPrefs(prev =>
      prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref]
    );

  const toggleEmpType = (type: EmpType) =>
    setEmpTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );

  const addRole = () => {
    if (!roleInput.trim() || desiredRoles.includes(roleInput.trim())) return;
    setDesiredRoles(prev => [...prev, roleInput.trim()]);
    setRoleInput('');
  };

  const removeRole = (role: string) => setDesiredRoles(prev => prev.filter(r => r !== role));

  function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
    return (
      <button
        onClick={onChange}
        className={`relative w-10 h-6 rounded-full transition-colors ${checked ? 'bg-primary-600' : 'bg-neutral-300'}`}
      >
        <span
          className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-1'}`}
        />
      </button>
    );
  }

  return (
    <div className="space-y-6">
      {/* Job Search Status */}
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Job Search Status</label>
        <div className="flex flex-wrap gap-2">
          {SEARCH_STATUSES.map(s => (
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

      {/* Desired Roles */}
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Desired Roles</label>
        <div className="flex flex-wrap gap-2 mb-3">
          {desiredRoles.map(role => (
            <span
              key={role}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-primary-50 text-primary-700 border border-primary-200 rounded-full"
            >
              {role}
              <button onClick={() => removeRole(role)}>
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

      {/* Work Preference */}
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Work Preference</label>
        <div className="flex gap-2">
          {WORK_PREFS.map(pref => (
            <button
              key={pref}
              onClick={() => toggleWorkPref(pref)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
                workPrefs.includes(pref)
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-primary-400'
              }`}
            >
              {pref}
            </button>
          ))}
        </div>
      </div>

      {/* Employment Type */}
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Employment Type</label>
        <div className="flex gap-2">
          {EMP_TYPES.map(type => (
            <button
              key={type}
              onClick={() => toggleEmpType(type)}
              className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
                empTypes.includes(type)
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-neutral-600 border-neutral-300 hover:border-primary-400'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Salary */}
      <div>
        <label className="text-sm font-semibold text-neutral-700 mb-3 block">Salary Expectations</label>
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500">Min</span>
            <div className="flex items-center gap-1 px-3 py-2.5 border border-neutral-300 rounded-lg">
              <span className="text-sm text-neutral-500">$</span>
              <input
                type="text"
                value={minSalary}
                onChange={e => setMinSalary(e.target.value)}
                className="w-24 text-sm text-neutral-900 outline-none"
              />
            </div>
          </div>
          <span className="text-neutral-400 mt-5">–</span>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500">Preferred</span>
            <div className="flex items-center gap-1 px-3 py-2.5 border border-neutral-300 rounded-lg">
              <span className="text-sm text-neutral-500">$</span>
              <input
                type="text"
                value={prefSalary}
                onChange={e => setPrefSalary(e.target.value)}
                className="w-24 text-sm text-neutral-900 outline-none"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500">Currency</span>
            <select className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white outline-none">
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500">Period</span>
            <select className="px-3 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white outline-none">
              <option>Per Year</option>
              <option>Per Month</option>
              <option>Per Hour</option>
            </select>
          </div>
        </div>
      </div>

      {/* Notice Period */}
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Notice Period"
          value={noticePeriod}
          onChange={setNoticePeriod}
          options={['Immediately', '2 Weeks', '4 Weeks', '1 Month', '2 Months', '3 Months']}
        />
        <InputField
          label="Available From"
          value={availableFrom}
          onChange={setAvailableFrom}
          type="date"
        />
      </div>

      {/* Toggles */}
      <div className="space-y-4">
        {[
          { label: 'Willing to Relocate', checked: willingToRelocate, onChange: () => setWillingToRelocate(v => !v) },
          { label: 'Open to International', checked: openToIntl, onChange: () => setOpenToIntl(v => !v) },
          { label: 'Show Salary to Recruiters', checked: showSalary, onChange: () => setShowSalary(v => !v) },
        ].map(item => (
          <div key={item.label} className="flex items-center justify-between py-2">
            <span className="text-sm text-neutral-700">{item.label}</span>
            <button
              onClick={item.onChange}
              className={`relative w-10 h-6 rounded-full transition-colors ${item.checked ? 'bg-primary-600' : 'bg-neutral-300'}`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${item.checked ? 'translate-x-5' : 'translate-x-1'}`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Career Direction Section ─────────────────────────────────────────────────

type Direction = 'continue' | 'senior' | 'change' | 'leadership' | 'unsure';

const DIRECTION_OPTIONS: { id: Direction; title: string; description: string }[] = [
  {
    id: 'continue',
    title: 'Continue growing in current profession',
    description: 'Deepen expertise and advance within your current field',
  },
  {
    id: 'senior',
    title: 'Move into a more senior role',
    description: 'Take on greater responsibility and lead larger initiatives',
  },
  {
    id: 'change',
    title: 'Change career direction',
    description: 'Pivot to a new industry, function, or type of work',
  },
  {
    id: 'leadership',
    title: 'Explore leadership',
    description: 'Transition into management or executive roles',
  },
  {
    id: 'unsure',
    title: "I'm not sure",
    description: "Let AI help you explore your options based on your background",
  },
];

function CareerDirectionSection() {
  const [selected, setSelected] = useState<Direction>('senior');
  const [futureRole, setFutureRole] = useState('Principal Engineer / Staff Engineer');

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {DIRECTION_OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setSelected(opt.id)}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              selected === opt.id
                ? 'border-primary-500 bg-primary-50'
                : 'border-neutral-200 bg-white hover:border-neutral-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selected === opt.id ? 'border-primary-500' : 'border-neutral-300'
                }`}
              >
                {selected === opt.id && (
                  <div className="w-2 h-2 rounded-full bg-primary-500" />
                )}
              </div>
              <div>
                <p className={`text-sm font-semibold ${selected === opt.id ? 'text-primary-800' : 'text-neutral-800'}`}>
                  {opt.title}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">{opt.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Desired Future Role */}
      <InputField
        label="Desired Future Role (optional)"
        value={futureRole}
        onChange={setFutureRole}
        placeholder="e.g. Principal Engineer, VP of Engineering"
      />

      {/* AI Info Card */}
      <div className="flex items-start gap-3 p-4 bg-ai-50 border border-ai-200 rounded-xl">
        <Info className="w-4 h-4 text-ai-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-ai-700 mb-1">What does this mean for matching?</p>
          <p className="text-xs text-ai-600">
            Your career direction tells our AI how to prioritize opportunities for you. Selecting "Senior Role" means we'll
            surface roles with greater scope and impact, weight your leadership experience higher, and filter out lateral
            moves. This affects both job matching scores and the AI-generated insights on each opportunity.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CandidateProfileEdit() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>('personal');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCancel = () => navigate('/candidate/profile');

  const renderSection = () => {
    switch (activeSection) {
      case 'personal':
        return <PersonalInfoSection />;
      case 'experience':
        return <ExperienceSection />;
      case 'education':
        return <EducationSection />;
      case 'skills':
        return <SkillsSection />;
      case 'languages':
        return <LanguagesSection />;
      case 'preferences':
        return <PreferencesSection />;
      case 'direction':
        return <CareerDirectionSection />;
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Left Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-neutral-200 sticky top-16 h-[calc(100vh-4rem)] flex flex-col">
        <div className="p-5 border-b border-neutral-100">
          <h2 className="text-base font-semibold text-neutral-900 mb-2">Edit Profile</h2>
          <button
            onClick={() => navigate('/candidate/profile')}
            className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-primary-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Profile
          </button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto space-y-0.5">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                activeSection === id
                  ? 'bg-primary-50 text-primary-700 font-semibold'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {/* Completeness Bar */}
        <div className="p-4 border-t border-neutral-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-neutral-500">Profile completeness</span>
            <span className="text-xs font-semibold text-primary-600">87%</span>
          </div>
          <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary-500 rounded-full" style={{ width: '87%' }} />
          </div>
        </div>
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-8 bg-neutral-50 overflow-y-auto">
        {saved && (
          <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-success-600 text-white text-sm font-medium rounded-xl shadow-lg">
            <Check className="w-4 h-4" />
            Changes saved!
          </div>
        )}

        <SectionHeader
          title={SECTION_LABELS[activeSection]}
          onSave={handleSave}
          onCancel={handleCancel}
        />

        <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
          {renderSection()}
        </div>

        <StickyFooter onSave={handleSave} />
      </main>
    </div>
  );
}
