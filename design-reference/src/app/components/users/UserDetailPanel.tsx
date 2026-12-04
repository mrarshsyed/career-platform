import { X, Mail, Phone, MapPin, Calendar, Briefcase, Award, Target, Zap, FileText, Activity, Edit, Trash2, Ban, CheckCircle } from 'lucide-react';
import { useState } from 'react';

interface UserDetailPanelProps {
  user: any;
  onClose: () => void;
}

export function UserDetailPanel({ user, onClose }: UserDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'settings'>('overview');

  if (!user) return null;

  const isCandidate = user.role === 'candidate';
  const isRecruiter = user.role === 'recruiter';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose}></div>

      {/* Slide-over Panel */}
      <div className="absolute inset-y-0 right-0 max-w-2xl w-full bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-50 to-ai-50 border-b border-neutral-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center">
                <span className="text-2xl font-semibold text-primary-700">
                  {user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-neutral-900">{user.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-semibold">
                    {user.role.replace('_', ' ').toUpperCase()}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    user.status === 'active' ? 'bg-success-100 text-success-700' :
                    user.status === 'suspended' ? 'bg-error-100 text-error-700' :
                    'bg-neutral-100 text-neutral-700'
                  }`}>
                    {user.status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/50 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-neutral-600" />
            </button>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-neutral-700">
              <Mail className="w-4 h-4 text-neutral-500" />
              {user.email}
            </div>
            {user.phone && (
              <div className="flex items-center gap-2 text-neutral-700">
                <Phone className="w-4 h-4 text-neutral-500" />
                {user.phone}
              </div>
            )}
            {user.location && (
              <div className="flex items-center gap-2 text-neutral-700">
                <MapPin className="w-4 h-4 text-neutral-500" />
                {user.location}
              </div>
            )}
            <div className="flex items-center gap-2 text-neutral-700">
              <Calendar className="w-4 h-4 text-neutral-500" />
              Joined {user.joinedDate}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="border-b border-neutral-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
              <Edit className="w-4 h-4" />
              Edit User
            </button>
            <button className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
              <Ban className="w-4 h-4" />
            </button>
            <button className="px-4 py-2 bg-white hover:bg-neutral-50 border border-neutral-300 text-error-600 rounded-lg font-medium text-sm transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-neutral-200 px-6">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`px-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'activity'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Activity
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'settings'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Settings
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Candidate-specific content */}
              {isCandidate && (
                <>
                  {/* AI & Scores */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-primary-50 to-ai-50 border border-primary-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-5 h-5 text-ai-600" />
                        <span className="text-sm font-medium text-neutral-700">AI Match Score</span>
                      </div>
                      <p className="text-3xl font-bold text-neutral-900">{user.aiScore || 92}<span className="text-lg text-neutral-600">/100</span></p>
                    </div>
                    <div className="bg-gradient-to-br from-success-50 to-primary-50 border border-success-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Award className="w-5 h-5 text-success-600" />
                        <span className="text-sm font-medium text-neutral-700">Skill Score</span>
                      </div>
                      <p className="text-3xl font-bold text-neutral-900">{user.skillScore || 8.4}<span className="text-lg text-neutral-600">/10</span></p>
                    </div>
                    <div className="bg-gradient-to-br from-secondary-50 to-primary-50 border border-secondary-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-5 h-5 text-secondary-600" />
                        <span className="text-sm font-medium text-neutral-700">IQ Score</span>
                      </div>
                      <p className="text-3xl font-bold text-neutral-900">{user.iqScore || 128}</p>
                    </div>
                    <div className="bg-white border border-neutral-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-5 h-5 text-primary-600" />
                        <span className="text-sm font-medium text-neutral-700">Profile Strength</span>
                      </div>
                      <p className="text-3xl font-bold text-neutral-900">{user.profileStrength || 85}<span className="text-lg text-neutral-600">%</span></p>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {(user.skills || ['React', 'TypeScript', 'Node.js', 'Python', 'AWS', 'Docker']).map((skill: string, index: number) => (
                        <span key={index} className="px-3 py-1.5 bg-primary-50 text-primary-700 border border-primary-200 rounded-lg text-sm font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Applications */}
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">Recent Applications</h3>
                    <div className="space-y-3">
                      {[
                        { company: 'Stripe', position: 'Senior Product Designer', status: 'Interview', date: '2 days ago' },
                        { company: 'Linear', position: 'Lead UX Designer', status: 'Applied', date: '5 days ago' },
                        { company: 'Vercel', position: 'Product Designer', status: 'Reviewing', date: '1 week ago' }
                      ].map((app, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                          <div>
                            <p className="font-medium text-neutral-900">{app.position}</p>
                            <p className="text-sm text-neutral-600">{app.company}</p>
                          </div>
                          <div className="text-right">
                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                              app.status === 'Interview' ? 'bg-info-100 text-info-700' :
                              app.status === 'Applied' ? 'bg-success-100 text-success-700' :
                              'bg-warning-100 text-warning-700'
                            }`}>
                              {app.status}
                            </span>
                            <p className="text-xs text-neutral-500 mt-1">{app.date}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* AI Auto Apply Settings */}
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">AI Auto Apply Settings</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-700">Auto Apply Enabled</span>
                        <div className="w-11 h-6 bg-primary-600 rounded-full relative cursor-pointer">
                          <span className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full transition-transform"></span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-700">Applications per day</span>
                        <span className="font-semibold text-neutral-900">10</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-700">Min match score</span>
                        <span className="font-semibold text-neutral-900">75%</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Recruiter-specific content */}
              {isRecruiter && (
                <>
                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white border border-neutral-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Briefcase className="w-5 h-5 text-primary-600" />
                        <span className="text-sm font-medium text-neutral-700">Jobs Posted</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900">{user.jobsPosted || 24}</p>
                    </div>
                    <div className="bg-white border border-neutral-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Activity className="w-5 h-5 text-success-600" />
                        <span className="text-sm font-medium text-neutral-700">Active Jobs</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900">{user.activeJobs || 12}</p>
                    </div>
                    <div className="bg-white border border-neutral-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Award className="w-5 h-5 text-ai-600" />
                        <span className="text-sm font-medium text-neutral-700">Hires</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900">{user.hires || 47}</p>
                    </div>
                  </div>

                  {/* Company Association */}
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">Company Association</h3>
                    <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-lg">
                      <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
                        <Briefcase className="w-6 h-6 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-900">{user.company || 'Stripe'}</p>
                        <p className="text-sm text-neutral-600">Enterprise Plan</p>
                      </div>
                    </div>
                  </div>

                  {/* Recent Jobs */}
                  <div className="bg-white border border-neutral-200 rounded-xl p-5">
                    <h3 className="text-base font-semibold text-neutral-900 mb-4">Recent Jobs</h3>
                    <div className="space-y-3">
                      {[
                        { title: 'Senior Product Designer', applicants: 127, status: 'Active' },
                        { title: 'UX Researcher', applicants: 89, status: 'Active' },
                        { title: 'Design Lead', applicants: 234, status: 'Closed' }
                      ].map((job, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                          <div>
                            <p className="font-medium text-neutral-900">{job.title}</p>
                            <p className="text-sm text-neutral-600">{job.applicants} applicants</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            job.status === 'Active' ? 'bg-success-100 text-success-700' : 'bg-neutral-100 text-neutral-700'
                          }`}>
                            {job.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-neutral-900">Activity Timeline</h3>
              <div className="space-y-4">
                {[
                  { action: 'Logged in', time: '2 hours ago', type: 'login' },
                  { action: 'Applied to Senior Designer at Stripe', time: '1 day ago', type: 'application' },
                  { action: 'Updated profile', time: '3 days ago', type: 'profile' },
                  { action: 'Completed IQ assessment', time: '5 days ago', type: 'assessment' },
                  { action: 'AI auto-applied to 5 jobs', time: '1 week ago', type: 'ai' }
                ].map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-white border border-neutral-200 rounded-lg">
                    <div className={`w-2 h-2 rounded-full mt-2 ${
                      activity.type === 'login' ? 'bg-neutral-400' :
                      activity.type === 'application' ? 'bg-primary-500' :
                      activity.type === 'profile' ? 'bg-success-500' :
                      activity.type === 'assessment' ? 'bg-secondary-500' :
                      'bg-ai-500'
                    }`}></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-neutral-900">{activity.action}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-5">
                <h3 className="text-base font-semibold text-neutral-900 mb-4">Account Settings</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">Email Notifications</label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                        <span className="text-sm text-neutral-700">Job recommendations</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                        <span className="text-sm text-neutral-700">Application updates</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" className="w-4 h-4 rounded" />
                        <span className="text-sm text-neutral-700">Marketing emails</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
