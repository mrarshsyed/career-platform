import { useState } from 'react';
import { Layout, Users, Building2, Filter, Eye, Edit, Trash2, CheckCircle, AlertCircle, Info, AlertTriangle, Bell, X, Search } from 'lucide-react';
import { TenantCard } from '../components/organizations/TenantCard';
import { UserCard } from '../components/users/UserCard';
import { CandidateCard } from '../components/candidates/CandidateCard';

export function Components() {
  const [showModal, setShowModal] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // Sample data for component examples
  const sampleTenant = {
    id: '1',
    name: 'Acme Corporation',
    logo: undefined,
    industry: 'Technology',
    size: 'Enterprise',
    status: 'active' as const,
    activeJobs: 24,
    totalCandidates: 1250,
    plan: 'Enterprise',
    joinedDate: 'Jan 2024',
    adminName: 'John Smith',
    adminEmail: 'john@acme.com',
    aiUsage: 2450,
    aiLimit: 10000
  };

  const sampleUser = {
    id: '1',
    name: 'Sarah Chen',
    email: 'sarah.chen@stripe.com',
    role: 'tenant_admin' as const,
    status: 'active' as const,
    company: 'Stripe',
    lastActive: '2 hours ago',
    phone: '+1 (555) 123-4567',
    location: 'San Francisco, CA',
    joinedDate: 'Jan 15, 2026'
  };

  const sampleCandidate = {
    id: '1',
    name: 'Alex Johnson',
    email: 'alex@email.com',
    avatar: undefined,
    location: 'New York, NY',
    currentRole: 'Senior Software Engineer',
    currentCompany: 'Tech Corp',
    experience: '7 years',
    aiScore: 94,
    profileStrength: 92,
    skillScore: 9.2,
    iqScore: 132,
    verified: true,
    careerLevel: 'Senior',
    topSkills: ['React', 'TypeScript', 'Node.js', 'AWS'],
    matchReadiness: 96,
    availability: 'Immediate',
    hasResume: true,
    lastActive: '2 hours ago',
    source: 'LinkedIn',
    recruiterOwner: 'John Doe'
  };

  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-gradient-to-br from-primary-600 to-ai-600 rounded-lg">
            <Layout className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">Component Library</h1>
            <p className="text-neutral-600 mt-1">Complete collection of reusable UI components</p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Cards Section */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Complex Component Cards</h2>
          </div>

          <div className="space-y-8">
            {/* Organization/Tenant Card */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">Organization Card</h3>
                <code className="text-xs bg-neutral-100 px-3 py-1 rounded">components/organizations/TenantCard.tsx</code>
              </div>
              <div className="max-w-md">
                <TenantCard
                  tenant={sampleTenant}
                  onSelect={() => {}}
                  onAction={(action) => console.log('Action:', action)}
                />
              </div>
            </div>

            {/* User Card */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">User Card</h3>
                <code className="text-xs bg-neutral-100 px-3 py-1 rounded">components/users/UserCard.tsx</code>
              </div>
              <div className="max-w-md">
                <UserCard
                  user={sampleUser}
                  onSelect={() => {}}
                  onAction={(action) => console.log('Action:', action)}
                />
              </div>
            </div>

            {/* Candidate Card */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">Candidate Card</h3>
                <code className="text-xs bg-neutral-100 px-3 py-1 rounded">components/candidates/CandidateCard.tsx</code>
              </div>
              <div className="max-w-md">
                <CandidateCard
                  candidate={sampleCandidate}
                  onSelect={() => {}}
                  onAction={(action) => console.log('Action:', action)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Stats Cards */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Stats Cards</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-neutral-200 rounded-xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary-500 to-primary-600 opacity-10 rounded-full -mr-8 -mt-8"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-neutral-500">Total Users</p>
                  <Users className="w-5 h-5 text-neutral-400" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">2,450</p>
                <p className="text-xs text-neutral-500 mt-1">+12% this month</p>
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-success-500 to-success-600 opacity-10 rounded-full -mr-8 -mt-8"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-neutral-500">Active Organizations</p>
                  <Building2 className="w-5 h-5 text-neutral-400" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">48</p>
                <p className="text-xs text-neutral-500 mt-1">+3 new this week</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-neutral-500">AI Score Avg</p>
                <CheckCircle className="w-5 h-5 text-ai-600" />
              </div>
              <p className="text-2xl font-bold text-neutral-900">87.5</p>
              <p className="text-xs text-ai-600 mt-1">↑ 2.3 points</p>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-warning-500 to-warning-600 opacity-10 rounded-full -mr-8 -mt-8"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-neutral-500">Pending Reviews</p>
                  <AlertCircle className="w-5 h-5 text-neutral-400" />
                </div>
                <p className="text-2xl font-bold text-neutral-900">24</p>
                <p className="text-xs text-neutral-500 mt-1">Requires attention</p>
              </div>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Buttons</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Primary Buttons</h3>
              <div className="flex flex-wrap gap-3">
                <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
                  Primary Button
                </button>
                <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  With Icon
                </button>
                <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors opacity-50 cursor-not-allowed" disabled>
                  Disabled
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Secondary Buttons</h3>
              <div className="flex flex-wrap gap-3">
                <button className="px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                  Secondary Button
                </button>
                <button className="px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  With Icon
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Gradient Buttons (AI Features)</h3>
              <div className="flex flex-wrap gap-3">
                <button className="px-4 py-2.5 bg-gradient-to-r from-primary-600 to-ai-600 hover:from-primary-700 hover:to-ai-700 text-white rounded-lg font-medium text-sm transition-all">
                  AI Feature Button
                </button>
                <button className="px-4 py-2.5 bg-gradient-to-r from-primary-600 to-ai-600 hover:from-primary-700 hover:to-ai-700 text-white rounded-lg font-medium text-sm transition-all flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  AI Action
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Icon Buttons</h3>
              <div className="flex flex-wrap gap-3">
                <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                  <Eye className="w-5 h-5 text-neutral-600" />
                </button>
                <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
                  <Edit className="w-5 h-5 text-neutral-600" />
                </button>
                <button className="p-2 hover:bg-error-100 rounded-lg transition-colors">
                  <Trash2 className="w-5 h-5 text-error-600" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Badges & Tags */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Badges & Tags</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Status Badges</h3>
              <div className="flex flex-wrap gap-3">
                <span className="px-3 py-1 bg-success-100 text-success-700 rounded-full text-sm font-medium">Active</span>
                <span className="px-3 py-1 bg-warning-100 text-warning-700 rounded-full text-sm font-medium">Pending</span>
                <span className="px-3 py-1 bg-error-100 text-error-700 rounded-full text-sm font-medium">Inactive</span>
                <span className="px-3 py-1 bg-neutral-100 text-neutral-700 rounded-full text-sm font-medium">Draft</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Role Badges</h3>
              <div className="flex flex-wrap gap-3">
                <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-md text-xs font-medium">Super Admin</span>
                <span className="px-3 py-1 bg-secondary-100 text-secondary-700 rounded-md text-xs font-medium">Tenant Admin</span>
                <span className="px-3 py-1 bg-ai-100 text-ai-700 rounded-md text-xs font-medium">Recruiter</span>
                <span className="px-3 py-1 bg-neutral-100 text-neutral-700 rounded-md text-xs font-medium">Candidate</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Skill Tags</h3>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium">React</span>
                <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium">TypeScript</span>
                <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium">Node.js</span>
                <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium">AWS</span>
                <span className="px-2 py-1 bg-neutral-100 text-neutral-600 rounded-md text-xs font-medium">+12</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Count Badges</h3>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-700">Active Jobs</span>
                  <span className="px-2 py-0.5 bg-primary-600 text-white rounded-full text-xs font-medium">24</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-700">Notifications</span>
                  <span className="px-2 py-0.5 bg-error-600 text-white rounded-full text-xs font-medium">5</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Alerts & Notifications */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Alerts & Notifications</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-success-50 border border-success-200 rounded-lg">
              <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-success-900">Success Alert</p>
                <p className="text-sm text-success-700 mt-1">Your changes have been saved successfully.</p>
              </div>
              <button className="p-1 hover:bg-success-100 rounded transition-colors">
                <X className="w-4 h-4 text-success-600" />
              </button>
            </div>

            <div className="flex items-start gap-3 p-4 bg-error-50 border border-error-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-error-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-error-900">Error Alert</p>
                <p className="text-sm text-error-700 mt-1">There was an error processing your request. Please try again.</p>
              </div>
              <button className="p-1 hover:bg-error-100 rounded transition-colors">
                <X className="w-4 h-4 text-error-600" />
              </button>
            </div>

            <div className="flex items-start gap-3 p-4 bg-warning-50 border border-warning-200 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-warning-900">Warning Alert</p>
                <p className="text-sm text-warning-700 mt-1">This action cannot be undone. Please proceed with caution.</p>
              </div>
              <button className="p-1 hover:bg-warning-100 rounded transition-colors">
                <X className="w-4 h-4 text-warning-600" />
              </button>
            </div>

            <div className="flex items-start gap-3 p-4 bg-primary-50 border border-primary-200 rounded-lg">
              <Info className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-primary-900">Info Alert</p>
                <p className="text-sm text-primary-700 mt-1">New features are now available. Check out the latest updates.</p>
              </div>
              <button className="p-1 hover:bg-primary-100 rounded transition-colors">
                <X className="w-4 h-4 text-primary-600" />
              </button>
            </div>
          </div>
        </section>

        {/* Form Elements */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Form Elements</h2>
          </div>

          <div className="max-w-2xl space-y-6">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Text Input</label>
              <input
                type="text"
                placeholder="Enter text..."
                className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Input with Icon</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Select Dropdown</label>
              <select className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all">
                <option>Option 1</option>
                <option>Option 2</option>
                <option>Option 3</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Textarea</label>
              <textarea
                rows={4}
                placeholder="Enter description..."
                className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all resize-none"
              ></textarea>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-3">Checkboxes</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                  <span className="text-sm text-neutral-700">Option 1</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" defaultChecked />
                  <span className="text-sm text-neutral-700">Option 2 (checked)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500" />
                  <span className="text-sm text-neutral-700">Option 3</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-3">Radio Buttons</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="radio-example" className="w-4 h-4 border-neutral-300 text-primary-600 focus:ring-primary-500" />
                  <span className="text-sm text-neutral-700">Option 1</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="radio-example" className="w-4 h-4 border-neutral-300 text-primary-600 focus:ring-primary-500" defaultChecked />
                  <span className="text-sm text-neutral-700">Option 2 (selected)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="radio-example" className="w-4 h-4 border-neutral-300 text-primary-600 focus:ring-primary-500" />
                  <span className="text-sm text-neutral-700">Option 3</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Empty States */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Empty States</h2>
          </div>

          <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-12 text-center">
            <Users className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">No items found</h3>
            <p className="text-neutral-600 mb-6">Get started by creating your first item</p>
            <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
              Create Item
            </button>
          </div>
        </section>

        {/* Loading States */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Loading States</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Skeleton Loaders</h3>
              <div className="space-y-3">
                <div className="h-4 bg-neutral-200 rounded animate-pulse w-3/4"></div>
                <div className="h-4 bg-neutral-200 rounded animate-pulse w-1/2"></div>
                <div className="h-4 bg-neutral-200 rounded animate-pulse w-2/3"></div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-3">Spinner</h3>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-neutral-300 border-t-primary-600 rounded-full animate-spin"></div>
                <span className="text-sm text-neutral-600">Loading...</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
