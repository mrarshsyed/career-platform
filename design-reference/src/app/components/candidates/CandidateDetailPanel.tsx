import { X, User, Sparkles, TrendingUp, Award, Brain, Target, FileText, Zap, Activity, CheckCircle, AlertCircle, MapPin, Mail, Phone, Linkedin, Github, Globe, Briefcase, GraduationCap, Calendar } from 'lucide-react';
import { useState, useId } from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, Area, AreaChart } from 'recharts';

interface CandidateDetailPanelProps {
  candidate: any;
  onClose: () => void;
}

export function CandidateDetailPanel({ candidate, onClose }: CandidateDetailPanelProps) {
  const [activeTab, setActiveTab] = useState('scorecard');
  const gradientId = useId();

  const tabs = [
    { id: 'scorecard', label: 'Career Scorecard', icon: Sparkles },
    { id: 'experience', label: 'Experience & Education', icon: Briefcase },
    { id: 'insights', label: 'AI Insights', icon: Brain },
    { id: 'skills', label: 'Skill Intelligence', icon: Award },
    { id: 'cognitive', label: 'Cognitive', icon: Brain },
    { id: 'matching', label: 'Match Readiness', icon: Target },
    { id: 'resume', label: 'Resume Intel', icon: FileText },
    { id: 'activity', label: 'Activity', icon: Activity }
  ];

  const skillsRadarData = [
    { skill: 'React', proficiency: 92, market: 88 },
    { skill: 'TypeScript', proficiency: 88, market: 90 },
    { skill: 'Node.js', proficiency: 85, market: 82 },
    { skill: 'Python', proficiency: 78, market: 95 },
    { skill: 'AWS', proficiency: 72, market: 92 },
    { skill: 'Design', proficiency: 68, market: 75 }
  ];

  const cognitiveData = [
    { category: 'Logical', score: 88 },
    { category: 'Numerical', score: 92 },
    { category: 'Verbal', score: 85 },
    { category: 'Problem Solving', score: 90 }
  ];

  const careerPathData = [
    { year: '2024', title: 'Senior Engineer', salary: 120 },
    { year: '2025', title: 'Staff Engineer', salary: 160 },
    { year: '2026', title: 'Principal Engineer', salary: 200 },
    { year: '2027', title: 'Engineering Manager', salary: 220 },
    { year: '2028', title: 'Director', salary: 280 }
  ];

  const matchReadinessData = [
    { role: 'Senior Software Engineer', match: 94 },
    { role: 'Frontend Architect', match: 88 },
    { role: 'Full Stack Engineer', match: 92 },
    { role: 'Technical Lead', match: 85 },
    { role: 'Engineering Manager', match: 72 }
  ];

  const activityData = [
    { month: 'Jan', applications: 12, interviews: 5, offers: 1 },
    { month: 'Feb', applications: 15, interviews: 7, offers: 2 },
    { month: 'Mar', applications: 18, interviews: 9, offers: 2 },
    { month: 'Apr', applications: 20, interviews: 11, offers: 3 },
    { month: 'May', applications: 14, interviews: 8, offers: 2 }
  ];

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-end z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full md:w-[900px] h-full md:h-[90vh] md:rounded-l-2xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-start gap-4">
              {candidate.avatar ? (
                <img src={candidate.avatar} alt={candidate.name} className="w-16 h-16 rounded-full object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
                  <User className="w-8 h-8 text-primary-600" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-neutral-900">{candidate.name}</h2>
                  {candidate.verified && (
                    <CheckCircle className="w-5 h-5 text-success-500" />
                  )}
                </div>
                {candidate.currentRole && (
                  <p className="text-neutral-600 mt-1">{candidate.currentRole}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm text-neutral-500">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{candidate.location}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Mail className="w-4 h-4" />
                    <span>{candidate.email}</span>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-neutral-600" />
            </button>
          </div>

          {/* Quick Score Overview */}
          <div className="grid grid-cols-4 gap-3">
            <div className="text-center p-3 bg-gradient-to-br from-ai-50 to-primary-50 rounded-lg border border-ai-200">
              <Sparkles className="w-4 h-4 text-ai-600 mx-auto mb-1" />
              <p className="text-xs text-neutral-600 mb-1">AI Score</p>
              <p className="text-xl font-bold text-ai-700">{candidate.aiScore}</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <TrendingUp className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
              <p className="text-xs text-neutral-500 mb-1">Profile</p>
              <p className="text-xl font-bold text-neutral-900">{candidate.profileStrength}%</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <Award className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
              <p className="text-xs text-neutral-500 mb-1">Skills</p>
              <p className="text-xl font-bold text-neutral-900">{candidate.skillScore}</p>
            </div>
            <div className="text-center p-3 bg-neutral-50 rounded-lg">
              <Brain className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
              <p className="text-xs text-neutral-500 mb-1">IQ</p>
              <p className="text-xl font-bold text-neutral-900">{candidate.iqScore}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-neutral-200 px-6 overflow-x-auto">
          <div className="flex gap-6">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 px-1 py-3 border-b-2 transition-colors whitespace-nowrap text-sm font-medium
                    ${activeTab === tab.id
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-neutral-600 hover:text-neutral-900'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* Career Scorecard Tab */}
          {activeTab === 'scorecard' && (
            <div className="space-y-6">
              {/* AI Career Score */}
              <div className="bg-gradient-to-br from-ai-50 via-primary-50 to-secondary-50 rounded-2xl p-6 border border-ai-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white rounded-xl shadow-sm">
                      <Sparkles className="w-6 h-6 text-ai-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-neutral-900">AI Career Score</h3>
                      <p className="text-sm text-neutral-600">Overall career intelligence rating</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-bold text-ai-700">{candidate.aiScore}</p>
                    <p className="text-sm text-success-600 font-medium">+5 this month</p>
                  </div>
                </div>
                <div className="w-full h-3 bg-white rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-ai-500 to-primary-600"
                    style={{ width: `${candidate.aiScore}%` }}
                  ></div>
                </div>
              </div>

              {/* Score Breakdown */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary-600" />
                      <span className="font-semibold text-neutral-900">Profile Strength</span>
                    </div>
                    <span className="text-2xl font-bold text-neutral-900">{candidate.profileStrength}%</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Completeness</span>
                      <span className="font-medium text-neutral-900">95%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Quality</span>
                      <span className="font-medium text-neutral-900">88%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Verification</span>
                      <span className="font-medium text-success-600">Verified</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-secondary-600" />
                      <span className="font-semibold text-neutral-900">Skill Score</span>
                    </div>
                    <span className="text-2xl font-bold text-neutral-900">{candidate.skillScore}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Verified Skills</span>
                      <span className="font-medium text-neutral-900">{candidate.topSkills.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Avg Proficiency</span>
                      <span className="font-medium text-neutral-900">87%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Market Demand</span>
                      <span className="font-medium text-success-600">High</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-ai-600" />
                      <span className="font-semibold text-neutral-900">Cognitive Score</span>
                    </div>
                    <span className="text-2xl font-bold text-neutral-900">{candidate.iqScore}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Percentile</span>
                      <span className="font-medium text-neutral-900">Top 15%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Assessment</span>
                      <span className="font-medium text-success-600">Completed</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Last Updated</span>
                      <span className="font-medium text-neutral-600">2 weeks ago</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Target className="w-5 h-5 text-success-600" />
                      <span className="font-semibold text-neutral-900">Match Readiness</span>
                    </div>
                    <span className="text-2xl font-bold text-neutral-900">{candidate.matchReadiness}%</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Job Matches</span>
                      <span className="font-medium text-neutral-900">247</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Strong Matches</span>
                      <span className="font-medium text-success-600">32</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Response Rate</span>
                      <span className="font-medium text-neutral-900">68%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Career Level */}
              <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                <h3 className="font-semibold text-neutral-900 mb-4">Career Level & Experience</h3>
                <div className="flex items-center gap-4">
                  <span className="px-4 py-2 bg-secondary-100 text-secondary-700 rounded-full font-medium">
                    {candidate.careerLevel}
                  </span>
                  <span className="text-neutral-600">{candidate.experience} experience</span>
                  <span className="text-neutral-400">•</span>
                  <span className="text-neutral-600">Ready for: Senior → Lead roles</span>
                </div>
              </div>
            </div>
          )}

          {/* Experience & Education Tab */}
          {activeTab === 'experience' && (
            <div className="space-y-6">
              {/* Work Experience */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Briefcase className="w-5 h-5 text-primary-600" />
                  <h3 className="font-semibold text-neutral-900">Work Experience</h3>
                </div>
                <div className="space-y-6">
                  {/* Current Role */}
                  <div className="relative pl-6 pb-6 border-l-2 border-primary-300">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-primary-600 border-2 border-white"></div>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-neutral-900">{candidate.currentRole || 'Senior Software Engineer'}</h4>
                        <p className="text-sm text-primary-600 font-medium">{candidate.currentCompany || 'Tech Corp'}</p>
                      </div>
                      <span className="px-3 py-1 bg-success-100 text-success-700 rounded-full text-xs font-medium">Current</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-neutral-500 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Jan 2022 - Present · 3 years</span>
                      </div>
                      <span>•</span>
                      <span>{candidate.location}</span>
                    </div>
                    <ul className="space-y-2 text-sm text-neutral-700">
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Led development of microservices architecture serving 2M+ users, reducing latency by 40%</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Architected and implemented real-time data pipeline processing 500k events/second</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Mentored team of 5 junior engineers, improving code quality and deployment frequency by 60%</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Introduced automated testing framework, achieving 92% code coverage</span>
                      </li>
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'AWS', 'Docker'].map((tech, idx) => (
                        <span key={idx} className="px-2 py-1 bg-neutral-100 text-neutral-700 rounded text-xs font-medium">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Previous Role 1 */}
                  <div className="relative pl-6 pb-6 border-l-2 border-neutral-200">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-neutral-300"></div>
                    <div className="mb-2">
                      <h4 className="font-semibold text-neutral-900">Software Engineer</h4>
                      <p className="text-sm text-neutral-600 font-medium">StartupXYZ</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-neutral-500 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Mar 2020 - Dec 2021 · 1 year 10 months</span>
                      </div>
                      <span>•</span>
                      <span>San Francisco, CA</span>
                    </div>
                    <ul className="space-y-2 text-sm text-neutral-700">
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Built and deployed customer-facing web application used by 100k+ monthly active users</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Collaborated with design team to implement responsive UI/UX improvements, increasing engagement by 35%</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Optimized database queries and caching strategies, improving page load times by 50%</span>
                      </li>
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {['React', 'JavaScript', 'Python', 'MongoDB', 'Redis'].map((tech, idx) => (
                        <span key={idx} className="px-2 py-1 bg-neutral-100 text-neutral-700 rounded text-xs font-medium">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Previous Role 2 */}
                  <div className="relative pl-6">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-neutral-300"></div>
                    <div className="mb-2">
                      <h4 className="font-semibold text-neutral-900">Junior Developer</h4>
                      <p className="text-sm text-neutral-600 font-medium">WebDev Agency</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-neutral-500 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Jun 2018 - Feb 2020 · 1 year 9 months</span>
                      </div>
                      <span>•</span>
                      <span>Remote</span>
                    </div>
                    <ul className="space-y-2 text-sm text-neutral-700">
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Developed custom WordPress themes and plugins for 20+ client projects</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Implemented responsive designs and cross-browser compatibility for client websites</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 mt-1.5 flex-shrink-0"></span>
                        <span>Provided technical support and training to clients on content management</span>
                      </li>
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {['HTML', 'CSS', 'JavaScript', 'PHP', 'WordPress'].map((tech, idx) => (
                        <span key={idx} className="px-2 py-1 bg-neutral-100 text-neutral-700 rounded text-xs font-medium">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Education */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <GraduationCap className="w-5 h-5 text-secondary-600" />
                  <h3 className="font-semibold text-neutral-900">Education</h3>
                </div>
                <div className="space-y-6">
                  {/* Degree 1 */}
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-secondary-100 to-purple-100 flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="w-6 h-6 text-secondary-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900">Bachelor of Science in Computer Science</h4>
                      <p className="text-sm text-neutral-600 font-medium mt-1">Stanford University</p>
                      <div className="flex items-center gap-3 text-sm text-neutral-500 mt-2">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>2014 - 2018</span>
                        </div>
                        <span>•</span>
                        <span>GPA: 3.8/4.0</span>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-neutral-700 mb-2">
                          <span className="font-medium">Relevant Coursework:</span> Data Structures, Algorithms,
                          Database Systems, Operating Systems, Machine Learning, Web Development
                        </p>
                        <p className="text-sm text-neutral-700">
                          <span className="font-medium">Honors:</span> Dean's List (All Semesters), Computer Science Award for Excellence
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Degree 2 / Certification */}
                  <div className="flex items-start gap-4 pt-4 border-t border-neutral-100">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary-100 to-ai-100 flex items-center justify-center flex-shrink-0">
                      <Award className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900">AWS Certified Solutions Architect - Professional</h4>
                      <p className="text-sm text-neutral-600 font-medium mt-1">Amazon Web Services</p>
                      <div className="flex items-center gap-3 text-sm text-neutral-500 mt-2">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>Issued: Mar 2023</span>
                        </div>
                        <span>•</span>
                        <span>Expires: Mar 2026</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Certifications & Courses */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Award className="w-5 h-5 text-warning-600" />
                  <h3 className="font-semibold text-neutral-900">Additional Certifications</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { name: 'Google Cloud Professional Architect', issuer: 'Google Cloud', date: '2024' },
                    { name: 'Certified Kubernetes Administrator', issuer: 'CNCF', date: '2023' },
                    { name: 'Meta React Advanced Certification', issuer: 'Meta', date: '2023' },
                    { name: 'MongoDB Certified Developer', issuer: 'MongoDB', date: '2022' }
                  ].map((cert, idx) => (
                    <div key={idx} className="p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                      <p className="font-medium text-neutral-900 text-sm">{cert.name}</p>
                      <p className="text-xs text-neutral-600 mt-1">{cert.issuer} · {cert.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* AI Insights Tab */}
          {activeTab === 'insights' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4">
                {/* Career Readiness */}
                <div className="p-5 bg-gradient-to-br from-success-50 to-success-100 border border-success-200 rounded-xl">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-success-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900 mb-1">Excellent Career Readiness</h4>
                      <p className="text-sm text-neutral-700 mb-3">
                        Your profile shows strong indicators for senior-level positions. You're in the top 12% of candidates in your field.
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-success-600 text-white rounded-md text-xs font-medium">94% Ready</span>
                        <span className="text-xs text-neutral-600">Based on 47 data points</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Salary Insights */}
                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-start gap-3 mb-4">
                    <TrendingUp className="w-6 h-6 text-primary-600 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900 mb-1">Salary Market Position</h4>
                      <p className="text-sm text-neutral-600">
                        Based on your skills and experience, you're positioned for $140k-$180k range
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Market Average</span>
                      <span className="font-semibold text-neutral-900">$160,000</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Your Range</span>
                      <span className="font-semibold text-primary-600">$140k - $180k</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-600">Top 10% Earn</span>
                      <span className="font-semibold text-neutral-900">$200,000+</span>
                    </div>
                  </div>
                </div>

                {/* Skill Gaps */}
                <div className="p-5 bg-gradient-to-br from-warning-50 to-warning-100 border border-warning-200 rounded-xl">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-6 h-6 text-warning-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900 mb-1">Recommended Skill Improvements</h4>
                      <p className="text-sm text-neutral-700 mb-3">
                        Adding these skills could increase your match rate by 23% and unlock 64 additional opportunities
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1 bg-white border border-warning-300 text-warning-800 rounded-lg text-sm font-medium">
                          System Design
                        </span>
                        <span className="px-3 py-1 bg-white border border-warning-300 text-warning-800 rounded-lg text-sm font-medium">
                          Kubernetes
                        </span>
                        <span className="px-3 py-1 bg-white border border-warning-300 text-warning-800 rounded-lg text-sm font-medium">
                          GraphQL
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Career Growth */}
                <div className="p-5 bg-white border border-neutral-200 rounded-xl">
                  <div className="flex items-start gap-3 mb-4">
                    <Sparkles className="w-6 h-6 text-ai-600 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-neutral-900 mb-1">AI Career Growth Suggestion</h4>
                      <p className="text-sm text-neutral-600">
                        Optimize your path to Staff Engineer within 18 months
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary-700">1</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">Complete System Design certification</p>
                        <p className="text-xs text-neutral-600 mt-0.5">Expected impact: +12 points to AI score</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary-700">2</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">Lead 2-3 cross-functional projects</p>
                        <p className="text-xs text-neutral-600 mt-0.5">Focus on leadership experience</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary-700">3</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">Build technical mentorship portfolio</p>
                        <p className="text-xs text-neutral-600 mt-0.5">Document 5+ mentorship cases</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Skills Intelligence Tab */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              {/* Skills Radar */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Skill Proficiency vs Market Demand</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={skillsRadarData}>
                    <PolarGrid stroke="#e5e7eb" key="polar-grid-skills" />
                    <PolarAngleAxis dataKey="skill" stroke="#6b7280" fontSize={12} key="polar-angle-skills" />
                    <PolarRadiusAxis stroke="#9ca3af" fontSize={10} key="polar-radius-skills" />
                    <Radar name="Your Proficiency" dataKey="proficiency" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.3} key="radar-proficiency" />
                    <Radar name="Market Demand" dataKey="market" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} key="radar-market" />
                    <Tooltip key="tooltip-radar" />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Top Skills List */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Verified Skills</h3>
                <div className="space-y-3">
                  {candidate.topSkills.map((skill: string, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <CheckCircle className="w-4 h-4 text-success-500" />
                        <span className="font-medium text-neutral-900">{skill}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-32 h-2 bg-neutral-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-600"
                              style={{ width: `${85 + Math.random() * 15}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium text-neutral-600 w-12 text-right">
                            {Math.floor(85 + Math.random() * 15)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skill Gaps */}
              <div className="bg-gradient-to-br from-warning-50 to-warning-100 border border-warning-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Recommended Skills to Learn</h3>
                <div className="grid grid-cols-2 gap-3">
                  {['System Design', 'Kubernetes', 'GraphQL', 'Microservices'].map((skill, index) => (
                    <div key={index} className="p-3 bg-white border border-warning-300 rounded-lg">
                      <p className="font-medium text-neutral-900">{skill}</p>
                      <p className="text-xs text-neutral-600 mt-1">High market demand</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Cognitive Intelligence Tab */}
          {activeTab === 'cognitive' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-ai-50 to-primary-50 rounded-xl p-6 border border-ai-200">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-neutral-900">Cognitive Intelligence Score</h3>
                    <p className="text-sm text-neutral-600 mt-1">Based on comprehensive assessments</p>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-bold text-ai-700">{candidate.iqScore}</p>
                    <p className="text-sm text-neutral-600 mt-1">Top 15% percentile</p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Assessment Breakdown</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={cognitiveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-cognitive" />
                    <XAxis dataKey="category" stroke="#9ca3af" fontSize={12} key="xaxis-cognitive" />
                    <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-cognitive" />
                    <Tooltip key="tooltip-cognitive" />
                    <Bar dataKey="score" fill="#4f46e5" radius={[8, 8, 0, 0]} key="bar-cognitive" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {cognitiveData.map((item, index) => (
                  <div key={index} className="p-5 bg-white border border-neutral-200 rounded-xl">
                    <h4 className="font-semibold text-neutral-900 mb-2">{item.category}</h4>
                    <p className="text-3xl font-bold text-primary-600 mb-2">{item.score}</p>
                    <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-600"
                        style={{ width: `${item.score}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Match Readiness Tab */}
          {activeTab === 'matching' && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Top Role Matches</h3>
                <div className="space-y-3">
                  {matchReadinessData.map((match, index) => (
                    <div key={index} className="p-4 bg-neutral-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-neutral-900">{match.role}</span>
                        <span className="text-lg font-bold text-primary-600">{match.match}%</span>
                      </div>
                      <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary-500 to-ai-600"
                          style={{ width: `${match.match}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Career Path */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Career Path Projection</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={careerPathData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-career" />
                    <XAxis dataKey="year" stroke="#9ca3af" fontSize={12} key="xaxis-career" />
                    <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-career" />
                    <Tooltip key="tooltip-career" />
                    <Line type="monotone" dataKey="salary" stroke="#4f46e5" strokeWidth={3} key="line-career" />
                  </LineChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {careerPathData.map((path, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-neutral-600">{path.year}</span>
                      <span className="font-medium text-neutral-900">{path.title}</span>
                      <span className="font-semibold text-primary-600">${path.salary}k</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Resume Intelligence Tab */}
          {activeTab === 'resume' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-success-50 to-success-100 border border-success-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-neutral-900">Resume Score</h3>
                    <p className="text-sm text-neutral-600 mt-1">ATS optimization rating</p>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-bold text-success-700">87</p>
                    <p className="text-sm text-success-600">Excellent</p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Optimization Recommendations</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3 bg-success-50 border border-success-200 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-neutral-900">Strong action verbs</p>
                      <p className="text-sm text-neutral-600">Your resume uses effective action words</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-success-50 border border-success-200 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-neutral-900">Quantified achievements</p>
                      <p className="text-sm text-neutral-600">Good use of metrics and numbers</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-warning-50 border border-warning-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-neutral-900">Add more keywords</p>
                      <p className="text-sm text-neutral-600">Include: "microservices", "cloud architecture"</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === 'activity' && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Application Activity</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={activityData}>
                    <defs>
                      <linearGradient id={`${gradientId}-activity`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" key="grid-activity" />
                    <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} key="xaxis-activity" />
                    <YAxis stroke="#9ca3af" fontSize={12} key="yaxis-activity" />
                    <Tooltip key="tooltip-activity" />
                    <Area type="monotone" dataKey="applications" stroke="#4f46e5" fillOpacity={1} fill={`url(#${gradientId}-activity)`} key="area-activity" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Recent Activities */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6">
                <h3 className="font-semibold text-neutral-900 mb-4">Recent Activity Timeline</h3>
                <div className="space-y-4">
                  {[
                    { action: 'Applied to Senior Engineer at Stripe', time: '2 hours ago', type: 'application' },
                    { action: 'Interview scheduled with Vercel', time: '1 day ago', type: 'interview' },
                    { action: 'Profile updated - Added GraphQL skill', time: '3 days ago', type: 'update' },
                    { action: 'Received offer from Linear', time: '5 days ago', type: 'offer' },
                    { action: 'Completed cognitive assessment', time: '1 week ago', type: 'assessment' }
                  ].map((activity, index) => (
                    <div key={index} className="flex items-start gap-3 pb-4 border-b border-neutral-100 last:border-0">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        activity.type === 'offer' ? 'bg-success-500' :
                        activity.type === 'interview' ? 'bg-primary-500' :
                        activity.type === 'application' ? 'bg-ai-500' :
                        'bg-neutral-400'
                      }`}></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-neutral-900">{activity.action}</p>
                        <p className="text-xs text-neutral-500 mt-1">{activity.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
