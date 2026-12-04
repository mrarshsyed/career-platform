import { X, Upload, FileText, User, Sparkles, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useState } from 'react';

interface AddCandidateModalProps {
  onClose: () => void;
  onCreate: (candidateData: any) => void;
}

export function AddCandidateModal({ onClose, onCreate }: AddCandidateModalProps) {
  const [mode, setMode] = useState<'choose' | 'upload' | 'manual' | 'upload-only'>('choose');
  const [step, setStep] = useState(1);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState(false);
  const [formData, setFormData] = useState({
    // Personal Details
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
    currentCompany: '',
    currentRole: '',
    totalExperience: '',
    availability: 'immediate',
    // Education
    education: [] as any[],
    // Experience
    experience: [] as any[],
    // Skills
    skills: [] as string[],
    // Certifications
    certifications: [] as any[],
    // Resume
    resume: null as File | null,
    // AI Preferences
    aiAutoApply: false,
    aiMatchThreshold: 80
  });

  const handleFileUpload = async (file: File) => {
    setFormData({ ...formData, resume: file });

    if (mode === 'upload') {
      // Simulate AI parsing
      setParsing(true);
      await new Promise(resolve => setTimeout(resolve, 2500));

      // Mock parsed data
      setFormData({
        ...formData,
        resume: file,
        firstName: 'Sarah',
        lastName: 'Chen',
        email: 'sarah.chen@email.com',
        phone: '+1 (555) 123-4567',
        location: 'San Francisco, CA',
        currentCompany: 'Tech Corp',
        currentRole: 'Senior Software Engineer',
        totalExperience: '7 years',
        skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'System Design'],
        experience: [
          { company: 'Tech Corp', role: 'Senior Software Engineer', duration: '2021 - Present' },
          { company: 'StartupXYZ', role: 'Software Engineer', duration: '2018 - 2021' }
        ],
        education: [
          { degree: 'BS Computer Science', university: 'Stanford University', year: '2018' }
        ]
      });

      setParsing(false);
      setParsed(true);
    }
  };

  const handleSubmit = () => {
    onCreate(formData);
    onClose();
  };

  const updateField = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900">Add New Candidate</h2>
            {mode !== 'choose' && (
              <p className="text-sm text-neutral-600 mt-1">
                {mode === 'upload' && 'Upload resume and AI will parse the details'}
                {mode === 'manual' && `Step ${step} of 9`}
                {mode === 'upload-only' && 'Upload resume for later parsing'}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-neutral-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Choose Mode */}
          {mode === 'choose' && (
            <div className="px-6 py-8">
              <p className="text-neutral-600 mb-6">Choose how you'd like to add this candidate</p>
              <div className="grid grid-cols-3 gap-4">
                {/* Upload + AI Parse */}
                <button
                  onClick={() => setMode('upload')}
                  className="p-6 border-2 border-neutral-200 hover:border-primary-500 hover:bg-primary-50 rounded-xl transition-all text-center group"
                >
                  <div className="w-12 h-12 mx-auto mb-4 bg-gradient-to-br from-ai-100 to-primary-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Sparkles className="w-6 h-6 text-ai-600" />
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">Upload CV + AI Parse</h3>
                  <p className="text-sm text-neutral-600">AI automatically extracts all details</p>
                  <span className="inline-block mt-3 px-3 py-1 bg-ai-100 text-ai-700 rounded-full text-xs font-medium">
                    Recommended
                  </span>
                </button>

                {/* Manual Creation */}
                <button
                  onClick={() => setMode('manual')}
                  className="p-6 border-2 border-neutral-200 hover:border-primary-500 hover:bg-primary-50 rounded-xl transition-all text-center group"
                >
                  <div className="w-12 h-12 mx-auto mb-4 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <User className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">Manual Entry</h3>
                  <p className="text-sm text-neutral-600">Fill in candidate details step-by-step</p>
                </button>

                {/* Upload Only */}
                <button
                  onClick={() => setMode('upload-only')}
                  className="p-6 border-2 border-neutral-200 hover:border-primary-500 hover:bg-primary-50 rounded-xl transition-all text-center group"
                >
                  <div className="w-12 h-12 mx-auto mb-4 bg-gradient-to-br from-neutral-100 to-neutral-200 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FileText className="w-6 h-6 text-neutral-600" />
                  </div>
                  <h3 className="font-semibold text-neutral-900 mb-2">Upload CV Only</h3>
                  <p className="text-sm text-neutral-600">Store resume without parsing now</p>
                </button>
              </div>
            </div>
          )}

          {/* Upload + AI Parse Mode */}
          {mode === 'upload' && (
            <div className="px-6 py-8">
              {!formData.resume && (
                <div className="border-2 border-dashed border-neutral-300 rounded-xl p-12 text-center">
                  <Upload className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-neutral-900 mb-2">Upload Resume</h3>
                  <p className="text-sm text-neutral-600 mb-4">
                    Drag and drop or click to upload PDF, DOC, DOCX
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    className="hidden"
                    id="resume-upload"
                  />
                  <label
                    htmlFor="resume-upload"
                    className="inline-block px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium cursor-pointer transition-colors"
                  >
                    Choose File
                  </label>
                </div>
              )}

              {parsing && (
                <div className="bg-gradient-to-br from-ai-50 to-primary-50 rounded-xl p-8 text-center border border-ai-200">
                  <Loader2 className="w-12 h-12 text-ai-600 mx-auto mb-4 animate-spin" />
                  <h3 className="text-lg font-semibold text-neutral-900 mb-2">AI is parsing resume...</h3>
                  <p className="text-sm text-neutral-600">Extracting personal details, experience, skills, and education</p>
                </div>
              )}

              {parsed && !parsing && (
                <div className="space-y-6">
                  <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-success-600" />
                    <div>
                      <p className="font-medium text-success-900">Resume parsed successfully!</p>
                      <p className="text-sm text-success-700">Review and edit the extracted information below</p>
                    </div>
                  </div>

                  {/* Parsed Fields */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">First Name</label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Last Name</label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Phone</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Current Company</label>
                      <input
                        type="text"
                        value={formData.currentCompany}
                        onChange={(e) => updateField('currentCompany', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Current Role</label>
                      <input
                        type="text"
                        value={formData.currentRole}
                        onChange={(e) => updateField('currentRole', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>

                  {/* Skills */}
                  <div>
                    <label className="block text-sm font-medium text-neutral-900 mb-2">Skills (AI Detected)</label>
                    <div className="flex flex-wrap gap-2">
                      {formData.skills.map((skill, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-primary-100 text-primary-700 rounded-lg text-sm font-medium flex items-center gap-2"
                        >
                          {skill}
                          <button
                            onClick={() => updateField('skills', formData.skills.filter((_, i) => i !== index))}
                            className="hover:text-primary-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Manual Mode */}
          {mode === 'manual' && (
            <div className="px-6 py-8">
              <div className="mb-6">
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => (
                    <div
                      key={s}
                      className={`flex-1 h-2 rounded-full transition-all ${
                        s <= step ? 'bg-primary-600' : 'bg-neutral-200'
                      }`}
                    ></div>
                  ))}
                </div>
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">Personal Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">First Name *</label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => updateField('firstName', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Last Name *</label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => updateField('lastName', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Phone *</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-neutral-900 mb-2">Location</label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => updateField('location', e.target.value)}
                        placeholder="City, State/Country"
                        className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Upload Only Mode */}
          {mode === 'upload-only' && (
            <div className="px-6 py-8">
              <div className="border-2 border-dashed border-neutral-300 rounded-xl p-12 text-center">
                <Upload className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-neutral-900 mb-2">Upload Resume</h3>
                <p className="text-sm text-neutral-600 mb-4">
                  Resume will be stored and can be parsed later
                </p>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                  className="hidden"
                  id="resume-upload-only"
                />
                <label
                  htmlFor="resume-upload-only"
                  className="inline-block px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium cursor-pointer transition-colors"
                >
                  Choose File
                </label>
                {formData.resume && (
                  <div className="mt-4 p-3 bg-success-50 border border-success-200 rounded-lg inline-flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success-600" />
                    <span className="text-sm text-success-700">{formData.resume.name}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {mode !== 'choose' && (
          <div className="px-6 py-4 border-t border-neutral-200 flex items-center justify-between bg-neutral-50">
            <button
              onClick={() => {
                if (mode === 'manual' && step > 1) {
                  setStep(step - 1);
                } else {
                  setMode('choose');
                  setStep(1);
                  setParsed(false);
                }
              }}
              className="px-4 py-2 text-neutral-700 hover:bg-neutral-200 rounded-lg font-medium transition-colors"
            >
              Back
            </button>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-neutral-700 hover:bg-neutral-200 rounded-lg font-medium transition-colors"
              >
                Save as Draft
              </button>
              <button
                onClick={() => {
                  if (mode === 'manual' && step < 9) {
                    setStep(step + 1);
                  } else {
                    handleSubmit();
                  }
                }}
                disabled={mode === 'upload' && !parsed}
                className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === 'manual' && step < 9 ? 'Continue' : 'Add Candidate'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
