import { Palette, Type, Ruler, Layout, Sparkles, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

export function BrandKit() {
  const colors = {
    primary: [
      { name: 'primary-50', hex: '#f0f4ff', class: 'bg-primary-50' },
      { name: 'primary-100', hex: '#e0eaff', class: 'bg-primary-100' },
      { name: 'primary-200', hex: '#c7d7fe', class: 'bg-primary-200' },
      { name: 'primary-300', hex: '#a5b8fc', class: 'bg-primary-300' },
      { name: 'primary-400', hex: '#8b92f8', class: 'bg-primary-400' },
      { name: 'primary-500', hex: '#6366f1', class: 'bg-primary-500' },
      { name: 'primary-600', hex: '#4f46e5', class: 'bg-primary-600' },
      { name: 'primary-700', hex: '#4338ca', class: 'bg-primary-700' },
      { name: 'primary-800', hex: '#3730a3', class: 'bg-primary-800' },
      { name: 'primary-900', hex: '#312e81', class: 'bg-primary-900' }
    ],
    secondary: [
      { name: 'secondary-50', hex: '#fdf4ff', class: 'bg-secondary-50' },
      { name: 'secondary-100', hex: '#fae8ff', class: 'bg-secondary-100' },
      { name: 'secondary-200', hex: '#f5d0fe', class: 'bg-secondary-200' },
      { name: 'secondary-300', hex: '#f0abfc', class: 'bg-secondary-300' },
      { name: 'secondary-400', hex: '#e879f9', class: 'bg-secondary-400' },
      { name: 'secondary-500', hex: '#d946ef', class: 'bg-secondary-500' },
      { name: 'secondary-600', hex: '#c026d3', class: 'bg-secondary-600' },
      { name: 'secondary-700', hex: '#a21caf', class: 'bg-secondary-700' },
      { name: 'secondary-800', hex: '#86198f', class: 'bg-secondary-800' },
      { name: 'secondary-900', hex: '#701a75', class: 'bg-secondary-900' }
    ],
    ai: [
      { name: 'ai-50', hex: '#f5f3ff', class: 'bg-ai-50' },
      { name: 'ai-100', hex: '#ede9fe', class: 'bg-ai-100' },
      { name: 'ai-200', hex: '#ddd6fe', class: 'bg-ai-200' },
      { name: 'ai-300', hex: '#c4b5fd', class: 'bg-ai-300' },
      { name: 'ai-400', hex: '#a78bfa', class: 'bg-ai-400' },
      { name: 'ai-500', hex: '#8b5cf6', class: 'bg-ai-500' },
      { name: 'ai-600', hex: '#7c3aed', class: 'bg-ai-600' },
      { name: 'ai-700', hex: '#6d28d9', class: 'bg-ai-700' },
      { name: 'ai-800', hex: '#5b21b6', class: 'bg-ai-800' },
      { name: 'ai-900', hex: '#4c1d95', class: 'bg-ai-900' }
    ],
    success: [
      { name: 'success-50', hex: '#f0fdf4', class: 'bg-success-50' },
      { name: 'success-100', hex: '#dcfce7', class: 'bg-success-100' },
      { name: 'success-500', hex: '#22c55e', class: 'bg-success-500' },
      { name: 'success-600', hex: '#16a34a', class: 'bg-success-600' },
      { name: 'success-700', hex: '#15803d', class: 'bg-success-700' }
    ],
    warning: [
      { name: 'warning-50', hex: '#fffbeb', class: 'bg-warning-50' },
      { name: 'warning-100', hex: '#fef3c7', class: 'bg-warning-100' },
      { name: 'warning-500', hex: '#f59e0b', class: 'bg-warning-500' },
      { name: 'warning-600', hex: '#d97706', class: 'bg-warning-600' },
      { name: 'warning-700', hex: '#b45309', class: 'bg-warning-700' }
    ],
    error: [
      { name: 'error-50', hex: '#fef2f2', class: 'bg-error-50' },
      { name: 'error-100', hex: '#fee2e2', class: 'bg-error-100' },
      { name: 'error-500', hex: '#ef4444', class: 'bg-error-500' },
      { name: 'error-600', hex: '#dc2626', class: 'bg-error-600' },
      { name: 'error-700', hex: '#b91c1c', class: 'bg-error-700' }
    ],
    neutral: [
      { name: 'neutral-50', hex: '#fafafa', class: 'bg-neutral-50' },
      { name: 'neutral-100', hex: '#f5f5f5', class: 'bg-neutral-100' },
      { name: 'neutral-200', hex: '#e5e5e5', class: 'bg-neutral-200' },
      { name: 'neutral-300', hex: '#d4d4d4', class: 'bg-neutral-300' },
      { name: 'neutral-400', hex: '#a3a3a3', class: 'bg-neutral-400' },
      { name: 'neutral-500', hex: '#737373', class: 'bg-neutral-500' },
      { name: 'neutral-600', hex: '#525252', class: 'bg-neutral-600' },
      { name: 'neutral-700', hex: '#404040', class: 'bg-neutral-700' },
      { name: 'neutral-800', hex: '#262626', class: 'bg-neutral-800' },
      { name: 'neutral-900', hex: '#171717', class: 'bg-neutral-900' }
    ]
  };

  const typography = [
    { name: 'Display', class: 'text-6xl font-bold', example: 'Display Large' },
    { name: 'Heading 1', class: 'text-5xl font-bold', example: 'Heading 1' },
    { name: 'Heading 2', class: 'text-4xl font-bold', example: 'Heading 2' },
    { name: 'Heading 3', class: 'text-3xl font-bold', example: 'Heading 3' },
    { name: 'Heading 4', class: 'text-2xl font-bold', example: 'Heading 4' },
    { name: 'Heading 5', class: 'text-xl font-bold', example: 'Heading 5' },
    { name: 'Heading 6', class: 'text-lg font-bold', example: 'Heading 6' },
    { name: 'Body Large', class: 'text-lg', example: 'The quick brown fox jumps over the lazy dog' },
    { name: 'Body Regular', class: 'text-base', example: 'The quick brown fox jumps over the lazy dog' },
    { name: 'Body Small', class: 'text-sm', example: 'The quick brown fox jumps over the lazy dog' },
    { name: 'Caption', class: 'text-xs', example: 'The quick brown fox jumps over the lazy dog' }
  ];

  const fontWeights = [
    { name: 'Light', class: 'font-light', weight: '300' },
    { name: 'Regular', class: 'font-normal', weight: '400' },
    { name: 'Medium', class: 'font-medium', weight: '500' },
    { name: 'Semibold', class: 'font-semibold', weight: '600' },
    { name: 'Bold', class: 'font-bold', weight: '700' }
  ];

  const spacing = [
    { name: '0.5 (2px)', class: 'w-0.5 h-0.5', value: '2px' },
    { name: '1 (4px)', class: 'w-1 h-1', value: '4px' },
    { name: '2 (8px)', class: 'w-2 h-2', value: '8px' },
    { name: '3 (12px)', class: 'w-3 h-3', value: '12px' },
    { name: '4 (16px)', class: 'w-4 h-4', value: '16px' },
    { name: '5 (20px)', class: 'w-5 h-5', value: '20px' },
    { name: '6 (24px)', class: 'w-6 h-6', value: '24px' },
    { name: '8 (32px)', class: 'w-8 h-8', value: '32px' },
    { name: '10 (40px)', class: 'w-10 h-10', value: '40px' },
    { name: '12 (48px)', class: 'w-12 h-12', value: '48px' },
    { name: '16 (64px)', class: 'w-16 h-16', value: '64px' }
  ];

  const borderRadius = [
    { name: 'None', class: 'rounded-none', value: '0px' },
    { name: 'Small', class: 'rounded-sm', value: '2px' },
    { name: 'Default', class: 'rounded', value: '4px' },
    { name: 'Medium', class: 'rounded-md', value: '6px' },
    { name: 'Large', class: 'rounded-lg', value: '8px' },
    { name: 'XL', class: 'rounded-xl', value: '12px' },
    { name: '2XL', class: 'rounded-2xl', value: '16px' },
    { name: 'Full', class: 'rounded-full', value: '9999px' }
  ];

  const shadows = [
    { name: 'Small', class: 'shadow-sm', description: 'Subtle elevation' },
    { name: 'Default', class: 'shadow', description: 'Light shadow' },
    { name: 'Medium', class: 'shadow-md', description: 'Moderate elevation' },
    { name: 'Large', class: 'shadow-lg', description: 'High elevation' },
    { name: 'XL', class: 'shadow-xl', description: 'Very high elevation' },
    { name: '2XL', class: 'shadow-2xl', description: 'Maximum elevation' }
  ];

  return (
    <div className="max-w-[1800px] mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-gradient-to-br from-primary-600 to-ai-600 rounded-lg">
            <Palette className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">Brand Kit & Design System</h1>
            <p className="text-neutral-600 mt-1">Complete style guide and design tokens for CareerAI</p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Brand Identity */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Brand Identity</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-gradient-to-br from-primary-600 to-ai-600 rounded-xl">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7 text-primary-600" />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">CareerAI</h3>
              <p className="text-white/80 text-sm">AI-powered talent intelligence platform</p>
            </div>
            <div className="p-6 border-2 border-neutral-200 rounded-xl">
              <h4 className="font-semibold text-neutral-900 mb-3">Primary Gradient</h4>
              <div className="h-12 bg-gradient-to-r from-primary-600 to-ai-600 rounded-lg mb-2"></div>
              <code className="text-xs text-neutral-600">from-primary-600 to-ai-600</code>
            </div>
            <div className="p-6 border-2 border-neutral-200 rounded-xl">
              <h4 className="font-semibold text-neutral-900 mb-3">Secondary Gradient</h4>
              <div className="h-12 bg-gradient-to-r from-primary-50 to-ai-50 rounded-lg mb-2"></div>
              <code className="text-xs text-neutral-600">from-primary-50 to-ai-50</code>
            </div>
          </div>
        </section>

        {/* Color Palette */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Palette className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Color Palette</h2>
          </div>

          {Object.entries(colors).map(([category, shades]) => (
            <div key={category} className="mb-8 last:mb-0">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4 capitalize">{category}</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-10 gap-3">
                {shades.map((color) => (
                  <div key={color.name} className="space-y-2">
                    <div className={`${color.class} h-16 rounded-lg border border-neutral-200 shadow-sm`}></div>
                    <div>
                      <p className="text-xs font-medium text-neutral-900">{color.name}</p>
                      <p className="text-xs text-neutral-500 font-mono">{color.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Typography */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Type className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Typography</h2>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Type Scale</h3>
              <div className="space-y-4">
                {typography.map((type) => (
                  <div key={type.name} className="flex items-baseline gap-6 pb-4 border-b border-neutral-100 last:border-0">
                    <div className="w-32 flex-shrink-0">
                      <p className="text-sm font-medium text-neutral-700">{type.name}</p>
                      <code className="text-xs text-neutral-500">{type.class}</code>
                    </div>
                    <div className={`${type.class} text-neutral-900 flex-1`}>{type.example}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Font Weights</h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {fontWeights.map((weight) => (
                  <div key={weight.name} className="p-4 bg-neutral-50 rounded-lg">
                    <p className={`${weight.class} text-2xl text-neutral-900 mb-2`}>Aa</p>
                    <p className="text-sm font-medium text-neutral-900">{weight.name}</p>
                    <code className="text-xs text-neutral-500">{weight.weight}</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Spacing */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Ruler className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Spacing Scale</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {spacing.map((space) => (
              <div key={space.name} className="p-4 bg-neutral-50 rounded-lg">
                <div className={`${space.class} bg-primary-600 rounded mb-3`}></div>
                <p className="text-sm font-medium text-neutral-900">{space.name}</p>
                <code className="text-xs text-neutral-500">{space.value}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Border Radius */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Border Radius</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {borderRadius.map((radius) => (
              <div key={radius.name} className="p-4 bg-neutral-50 rounded-lg">
                <div className={`${radius.class} w-16 h-16 bg-primary-100 border-2 border-primary-600 mb-3`}></div>
                <p className="text-sm font-medium text-neutral-900">{radius.name}</p>
                <code className="text-xs text-neutral-500">{radius.value}</code>
              </div>
            ))}
          </div>
        </section>

        {/* Shadows */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Shadows</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {shadows.map((shadow) => (
              <div key={shadow.name} className="space-y-3">
                <div className={`${shadow.class} p-6 bg-white border border-neutral-200 rounded-xl`}>
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-ai-100 rounded-lg"></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-neutral-900">{shadow.name}</p>
                  <p className="text-xs text-neutral-500">{shadow.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Component Examples */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Layout className="w-5 h-5 text-primary-600" />
            <h2 className="text-xl font-bold text-neutral-900">Component Examples</h2>
          </div>

          <div className="space-y-8">
            {/* Buttons */}
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Buttons</h3>
              <div className="flex flex-wrap gap-3">
                <button className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium text-sm transition-colors">
                  Primary Button
                </button>
                <button className="px-4 py-2.5 bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm transition-colors">
                  Secondary Button
                </button>
                <button className="px-4 py-2.5 bg-gradient-to-r from-primary-600 to-ai-600 hover:from-primary-700 hover:to-ai-700 text-white rounded-lg font-medium text-sm transition-all">
                  Gradient Button
                </button>
                <button className="px-4 py-2.5 bg-success-600 hover:bg-success-700 text-white rounded-lg font-medium text-sm transition-colors">
                  Success Button
                </button>
                <button className="px-4 py-2.5 bg-error-600 hover:bg-error-700 text-white rounded-lg font-medium text-sm transition-colors">
                  Error Button
                </button>
              </div>
            </div>

            {/* Badges */}
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Badges</h3>
              <div className="flex flex-wrap gap-3">
                <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium">Primary</span>
                <span className="px-3 py-1 bg-secondary-100 text-secondary-700 rounded-full text-sm font-medium">Secondary</span>
                <span className="px-3 py-1 bg-success-100 text-success-700 rounded-full text-sm font-medium">Success</span>
                <span className="px-3 py-1 bg-warning-100 text-warning-700 rounded-full text-sm font-medium">Warning</span>
                <span className="px-3 py-1 bg-error-100 text-error-700 rounded-full text-sm font-medium">Error</span>
                <span className="px-3 py-1 bg-neutral-100 text-neutral-700 rounded-full text-sm font-medium">Neutral</span>
                <span className="px-3 py-1 bg-gradient-to-r from-primary-100 to-ai-100 text-primary-700 rounded-full text-sm font-medium">AI Feature</span>
              </div>
            </div>

            {/* Alerts */}
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Alerts</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-4 bg-success-50 border border-success-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-success-900">Success Alert</p>
                    <p className="text-sm text-success-700 mt-1">This is a success message with important information.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 bg-error-50 border border-error-200 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-error-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-error-900">Error Alert</p>
                    <p className="text-sm text-error-700 mt-1">This is an error message that requires attention.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 bg-warning-50 border border-warning-200 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-warning-900">Warning Alert</p>
                    <p className="text-sm text-warning-700 mt-1">This is a warning message to be cautious about.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 bg-primary-50 border border-primary-200 rounded-lg">
                  <Info className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-primary-900">Info Alert</p>
                    <p className="text-sm text-primary-700 mt-1">This is an informational message for your reference.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Cards */}
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Cards</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-neutral-200 rounded-xl p-5 hover:shadow-lg transition-shadow">
                  <h4 className="font-semibold text-neutral-900 mb-2">Default Card</h4>
                  <p className="text-sm text-neutral-600">Standard card with border and hover effect</p>
                </div>
                <div className="bg-gradient-to-br from-primary-50 to-ai-50 border border-primary-200 rounded-xl p-5">
                  <h4 className="font-semibold text-neutral-900 mb-2">Gradient Card</h4>
                  <p className="text-sm text-neutral-600">Card with gradient background</p>
                </div>
                <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-lg">
                  <h4 className="font-semibold text-neutral-900 mb-2">Elevated Card</h4>
                  <p className="text-sm text-neutral-600">Card with permanent shadow elevation</p>
                </div>
              </div>
            </div>

            {/* Form Inputs */}
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Form Inputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Input Field</label>
                  <input
                    type="text"
                    placeholder="Enter text..."
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Select Dropdown</label>
                  <select className="w-full px-4 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-all">
                    <option>Option 1</option>
                    <option>Option 2</option>
                    <option>Option 3</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Usage Guidelines */}
        <section className="bg-white border border-neutral-200 rounded-xl p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-6">Usage Guidelines</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-neutral-900 mb-3">✅ Do's</h3>
              <ul className="space-y-2 text-sm text-neutral-700">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 mt-1.5 flex-shrink-0"></span>
                  <span>Use primary colors for main actions and CTAs</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 mt-1.5 flex-shrink-0"></span>
                  <span>Apply AI gradient for AI-powered features</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 mt-1.5 flex-shrink-0"></span>
                  <span>Maintain consistent spacing using the spacing scale</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 mt-1.5 flex-shrink-0"></span>
                  <span>Use rounded corners (lg, xl, 2xl) for modern feel</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 mt-1.5 flex-shrink-0"></span>
                  <span>Keep shadows subtle for depth and hierarchy</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-neutral-900 mb-3">❌ Don'ts</h3>
              <ul className="space-y-2 text-sm text-neutral-700">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error-500 mt-1.5 flex-shrink-0"></span>
                  <span>Don't use custom colors outside the palette</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error-500 mt-1.5 flex-shrink-0"></span>
                  <span>Don't mix too many color variations in one view</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error-500 mt-1.5 flex-shrink-0"></span>
                  <span>Don't use arbitrary spacing values</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error-500 mt-1.5 flex-shrink-0"></span>
                  <span>Don't over-use gradients or AI styling</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-error-500 mt-1.5 flex-shrink-0"></span>
                  <span>Don't create heavy shadows that distract</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
