import { X, User, Sparkles, Award, Brain, Target, CheckCircle, TrendingUp } from 'lucide-react';

interface CandidateComparisonProps {
  candidates: any[];
  onClose: () => void;
}

export function CandidateComparison({ candidates, onClose }: CandidateComparisonProps) {
  if (candidates.length === 0) return null;

  const metrics = [
    { label: 'AI Career Score', key: 'aiScore', icon: Sparkles, color: 'text-ai-600' },
    { label: 'Profile Strength', key: 'profileStrength', icon: TrendingUp, color: 'text-primary-600' },
    { label: 'Skill Score', key: 'skillScore', icon: Award, color: 'text-secondary-600' },
    { label: 'IQ Score', key: 'iqScore', icon: Brain, color: 'text-purple-600' },
    { label: 'Match Readiness', key: 'matchReadiness', icon: Target, color: 'text-success-600' }
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-neutral-900">Compare Candidates</h2>
            <p className="text-sm text-neutral-600 mt-1">Side-by-side comparison of {candidates.length} candidates</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-neutral-600" />
          </button>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="bg-neutral-50 sticky top-0 z-10">
              <tr>
                <th className="text-left p-4 font-semibold text-neutral-900 w-48">Metric</th>
                {candidates.map(candidate => (
                  <th key={candidate.id} className="p-4 text-center min-w-[200px]">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
                        <User className="w-6 h-6 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-neutral-900">{candidate.name}</p>
                        <p className="text-xs text-neutral-600">{candidate.currentRole}</p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Basic Info */}
              <tr className="border-b border-neutral-100">
                <td className="p-4 font-medium text-neutral-700">Location</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4 text-center text-sm text-neutral-600">
                    {candidate.location}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-neutral-100 bg-neutral-50">
                <td className="p-4 font-medium text-neutral-700">Experience</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4 text-center text-sm text-neutral-600">
                    {candidate.experience}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-neutral-100">
                <td className="p-4 font-medium text-neutral-700">Current Company</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4 text-center text-sm text-neutral-600">
                    {candidate.currentCompany || '—'}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-neutral-100 bg-neutral-50">
                <td className="p-4 font-medium text-neutral-700">Availability</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4 text-center">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                      candidate.availability === 'Immediate' ? 'bg-success-100 text-success-700' :
                      candidate.availability === '2 weeks' ? 'bg-warning-100 text-warning-700' :
                      'bg-neutral-100 text-neutral-700'
                    }`}>
                      {candidate.availability || '—'}
                    </span>
                  </td>
                ))}
              </tr>

              {/* Scores */}
              {metrics.map((metric, index) => {
                const Icon = metric.icon;
                const values = candidates.map(c => c[metric.key]);
                const maxValue = Math.max(...values);

                return (
                  <tr key={metric.key} className={`border-b border-neutral-100 ${index % 2 === 0 ? '' : 'bg-neutral-50'}`}>
                    <td className="p-4 font-medium text-neutral-700">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${metric.color}`} />
                        {metric.label}
                      </div>
                    </td>
                    {candidates.map(candidate => {
                      const value = candidate[metric.key];
                      const isMax = value === maxValue;
                      return (
                        <td key={candidate.id} className="p-4 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className={`text-lg font-bold ${isMax ? metric.color : 'text-neutral-900'}`}>
                              {value}
                              {metric.key === 'profileStrength' || metric.key === 'matchReadiness' ? '%' : ''}
                            </span>
                            {isMax && (
                              <CheckCircle className="w-4 h-4 text-success-500" />
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Skills */}
              <tr className="border-b border-neutral-100">
                <td className="p-4 font-medium text-neutral-700">Top Skills</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4">
                    <div className="flex flex-wrap gap-1 justify-center">
                      {candidate.topSkills.slice(0, 3).map((skill: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Verification */}
              <tr className="bg-neutral-50">
                <td className="p-4 font-medium text-neutral-700">Verified</td>
                {candidates.map(candidate => (
                  <td key={candidate.id} className="p-4 text-center">
                    {candidate.verified ? (
                      <CheckCircle className="w-5 h-5 text-success-500 mx-auto" />
                    ) : (
                      <span className="text-sm text-neutral-400">Not verified</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-700 rounded-lg font-medium transition-colors"
          >
            Close
          </button>
          <button
            className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
          >
            Select Best Match
          </button>
        </div>
      </div>
    </div>
  );
}
