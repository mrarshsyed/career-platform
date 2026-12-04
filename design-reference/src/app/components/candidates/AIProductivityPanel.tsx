import { Sparkles, TrendingUp, Target, Lightbulb, Zap, Award, Users, AlertCircle } from 'lucide-react';

interface AIProductivityPanelProps {
  candidateCount: number;
}

export function AIProductivityPanel({ candidateCount }: AIProductivityPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
      {/* AI Quick Insights */}
      <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-ai-600" />
          <h3 className="font-semibold text-neutral-900">AI Quick Insights</h3>
        </div>
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <TrendingUp className="w-4 h-4 text-success-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-neutral-700">
              <span className="font-semibold text-success-700">32 candidates</span> have exceptional AI scores (90+)
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Target className="w-4 h-4 text-primary-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-neutral-700">
              <span className="font-semibold text-primary-700">87 candidates</span> available immediately
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Award className="w-4 h-4 text-warning-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-neutral-700">
              <span className="font-semibold text-warning-700">18 candidates</span> with verified skills
            </p>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="bg-gradient-to-br from-secondary-50 to-purple-50 border border-secondary-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-5 h-5 text-secondary-600" />
          <h3 className="font-semibold text-neutral-900">AI Recommendations</h3>
        </div>
        <div className="space-y-2">
          <button className="w-full text-left p-2 hover:bg-white/50 rounded-lg transition-colors">
            <p className="text-sm font-medium text-neutral-900">Top 10 matches for "Senior Engineer"</p>
            <p className="text-xs text-neutral-600 mt-0.5">AI-ranked by compatibility</p>
          </button>
          <button className="w-full text-left p-2 hover:bg-white/50 rounded-lg transition-colors">
            <p className="text-sm font-medium text-neutral-900">Hidden gems you might have missed</p>
            <p className="text-xs text-neutral-600 mt-0.5">12 high-potential candidates</p>
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-success-50 to-emerald-50 border border-success-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-5 h-5 text-success-600" />
          <h3 className="font-semibold text-neutral-900">Smart Actions</h3>
        </div>
        <div className="space-y-2">
          <button className="w-full flex items-center justify-between p-2 hover:bg-white/50 rounded-lg transition-colors">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-ai-600" />
              <span className="text-sm font-medium text-neutral-900">AI Auto-Screen</span>
            </div>
            <span className="text-xs text-neutral-600">45 new</span>
          </button>
          <button className="w-full flex items-center justify-between p-2 hover:bg-white/50 rounded-lg transition-colors">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-600" />
              <span className="text-sm font-medium text-neutral-900">Batch Assign</span>
            </div>
            <span className="text-xs text-neutral-600">23 unassigned</span>
          </button>
          <button className="w-full flex items-center justify-between p-2 hover:bg-white/50 rounded-lg transition-colors">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-warning-600" />
              <span className="text-sm font-medium text-neutral-900">Follow-up Needed</span>
            </div>
            <span className="text-xs text-neutral-600">16 pending</span>
          </button>
        </div>
      </div>
    </div>
  );
}
