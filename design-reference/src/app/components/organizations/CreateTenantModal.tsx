import { X, Building2, User, CreditCard, Shield } from 'lucide-react';
import { useState } from 'react';

interface CreateTenantModalProps {
  onClose: () => void;
  onCreate: (tenantData: any) => void;
}

export function CreateTenantModal({ onClose, onCreate }: CreateTenantModalProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    companyName: '',
    domain: '',
    industry: '',
    size: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    plan: 'professional',
    billingCycle: 'monthly',
    aiLimit: 10000,
    recruiterSeats: 5,
    enabledFeatures: ['ai_matching', 'analytics', 'integrations']
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      setStep(step + 1);
    } else {
      onCreate(formData);
    }
  };

  const updateField = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
  };

  const toggleFeature = (feature: string) => {
    const features = formData.enabledFeatures.includes(feature)
      ? formData.enabledFeatures.filter(f => f !== feature)
      : [...formData.enabledFeatures, feature];
    updateField('enabledFeatures', features);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900">Create New Tenant</h2>
            <p className="text-sm text-neutral-600 mt-1">Step {step} of 4</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-neutral-600" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 bg-neutral-50 border-b border-neutral-200">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map(s => (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full transition-all ${
                  s <= step ? 'bg-primary-600' : 'bg-neutral-200'
                }`}
              ></div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="px-6 py-6">
            {/* Step 1: Company Setup */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-primary-100 rounded-lg">
                    <Building2 className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900">Company Information</h3>
                    <p className="text-sm text-neutral-600">Basic details about the organization</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    placeholder="Acme Corporation"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Domain *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.domain}
                    onChange={(e) => updateField('domain', e.target.value)}
                    placeholder="acme.com"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-900 mb-2">
                      Industry
                    </label>
                    <select
                      value={formData.industry}
                      onChange={(e) => updateField('industry', e.target.value)}
                      className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="">Select industry</option>
                      <option value="technology">Technology</option>
                      <option value="finance">Finance</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="retail">Retail</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-900 mb-2">
                      Company Size
                    </label>
                    <select
                      value={formData.size}
                      onChange={(e) => updateField('size', e.target.value)}
                      className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="">Select size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="11-50">11-50 employees</option>
                      <option value="51-200">51-200 employees</option>
                      <option value="201-500">201-500 employees</option>
                      <option value="501+">501+ employees</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Tenant Admin Setup */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-secondary-100 rounded-lg">
                    <User className="w-6 h-6 text-secondary-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900">Tenant Administrator</h3>
                    <p className="text-sm text-neutral-600">Primary admin user for this tenant</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Admin Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.adminName}
                    onChange={(e) => updateField('adminName', e.target.value)}
                    placeholder="John Smith"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Admin Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.adminEmail}
                    onChange={(e) => updateField('adminEmail', e.target.value)}
                    placeholder="john@acme.com"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-2">
                    Admin Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.adminPhone}
                    onChange={(e) => updateField('adminPhone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}

            {/* Step 3: Subscription Assignment */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-ai-100 rounded-lg">
                    <CreditCard className="w-6 h-6 text-ai-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900">Subscription Plan</h3>
                    <p className="text-sm text-neutral-600">Configure billing and resource limits</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-3">
                    Plan Type *
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'starter', label: 'Starter', price: '$99' },
                      { value: 'professional', label: 'Professional', price: '$299' },
                      { value: 'enterprise', label: 'Enterprise', price: 'Custom' }
                    ].map(plan => (
                      <button
                        key={plan.value}
                        type="button"
                        onClick={() => updateField('plan', plan.value)}
                        className={`
                          p-4 border-2 rounded-lg text-center transition-all
                          ${formData.plan === plan.value
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-neutral-200 hover:border-neutral-300'
                          }
                        `}
                      >
                        <p className="font-semibold text-neutral-900">{plan.label}</p>
                        <p className="text-sm text-neutral-600 mt-1">{plan.price}/mo</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-900 mb-2">
                      Recruiter Seats
                    </label>
                    <input
                      type="number"
                      value={formData.recruiterSeats}
                      onChange={(e) => updateField('recruiterSeats', parseInt(e.target.value))}
                      min="1"
                      className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-900 mb-2">
                      AI Request Limit
                    </label>
                    <input
                      type="number"
                      value={formData.aiLimit}
                      onChange={(e) => updateField('aiLimit', parseInt(e.target.value))}
                      min="1000"
                      step="1000"
                      className="w-full px-4 py-2.5 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-900 mb-3">
                    Billing Cycle
                  </label>
                  <div className="flex gap-3">
                    {[
                      { value: 'monthly', label: 'Monthly' },
                      { value: 'annual', label: 'Annual (Save 20%)' }
                    ].map(cycle => (
                      <button
                        key={cycle.value}
                        type="button"
                        onClick={() => updateField('billingCycle', cycle.value)}
                        className={`
                          flex-1 p-3 border-2 rounded-lg transition-all
                          ${formData.billingCycle === cycle.value
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-neutral-200 hover:border-neutral-300'
                          }
                        `}
                      >
                        <p className="font-medium text-neutral-900">{cycle.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Feature Access Controls */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-3 bg-success-100 rounded-lg">
                    <Shield className="w-6 h-6 text-success-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900">Feature Access</h3>
                    <p className="text-sm text-neutral-600">Enable features for this tenant</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'ai_matching', label: 'AI-Powered Matching', desc: 'Intelligent candidate-job matching' },
                    { id: 'analytics', label: 'Advanced Analytics', desc: 'Detailed hiring insights and reports' },
                    { id: 'integrations', label: 'Third-Party Integrations', desc: 'Connect to external tools' },
                    { id: 'api_access', label: 'API Access', desc: 'Programmatic access to platform' },
                    { id: 'white_label', label: 'White Label Branding', desc: 'Custom branding and domain' },
                    { id: 'sso', label: 'Single Sign-On', desc: 'SSO authentication support' }
                  ].map(feature => (
                    <label
                      key={feature.id}
                      className="flex items-start gap-3 p-4 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={formData.enabledFeatures.includes(feature.id)}
                        onChange={() => toggleFeature(feature.id)}
                        className="mt-1 w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-neutral-900">{feature.label}</p>
                        <p className="text-sm text-neutral-600 mt-0.5">{feature.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 flex items-center justify-between bg-neutral-50">
          <button
            type="button"
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-4 py-2 text-neutral-700 hover:bg-neutral-200 rounded-lg font-medium transition-colors"
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          <button
            onClick={handleSubmit}
            className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
          >
            {step === 4 ? 'Create Tenant' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
