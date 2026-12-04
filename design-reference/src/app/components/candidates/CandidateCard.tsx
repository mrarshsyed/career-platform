import { User, Sparkles, TrendingUp, Award, CheckCircle, MapPin, Briefcase, Mail, ExternalLink, MoreVertical, Download, Edit, MessageSquare, Share2, UserPlus, FileText, Clock } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface CandidateCardProps {
  candidate: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    location: string;
    currentRole?: string;
    currentCompany?: string;
    experience: string;
    aiScore: number;
    profileStrength: number;
    skillScore: number;
    verified: boolean;
    careerLevel: string;
    topSkills: string[];
    matchReadiness: number;
    availability?: string;
    hasResume?: boolean;
    lastActive?: string;
    source?: string;
    recruiterOwner?: string;
  };
  onSelect: () => void;
  onAction: (action: string) => void;
}

export function CandidateCard({ candidate, onSelect, onAction }: CandidateCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-success-600';
    if (score >= 75) return 'text-primary-600';
    if (score >= 60) return 'text-warning-600';
    return 'text-neutral-600';
  };

  const getScoreGradient = (score: number) => {
    if (score >= 90) return 'from-success-500 to-success-600';
    if (score >= 75) return 'from-primary-500 to-ai-600';
    if (score >= 60) return 'from-warning-500 to-warning-600';
    return 'from-neutral-400 to-neutral-500';
  };

  return (
    <div className="relative bg-white border border-neutral-200 rounded-xl p-6 pl-12 hover:shadow-lg transition-all group">
      {/* Header */}
      <div className="flex items-start gap-4 mb-4">
        <div className="relative">
          {candidate.avatar ? (
            <img src={candidate.avatar} alt={candidate.name} className="w-14 h-14 rounded-full object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center">
              <User className="w-7 h-7 text-primary-600" />
            </div>
          )}
          {candidate.verified && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-success-500 rounded-full border-2 border-white flex items-center justify-center">
              <CheckCircle className="w-3 h-3 text-white" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-neutral-900 truncate">{candidate.name}</h3>
            {candidate.source && (
              <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded text-xs font-medium">
                {candidate.source}
              </span>
            )}
          </div>
          {candidate.currentRole && (
            <p className="text-sm text-neutral-900 truncate font-medium">{candidate.currentRole}</p>
          )}
          {candidate.currentCompany && (
            <p className="text-sm text-neutral-600 truncate">{candidate.currentCompany}</p>
          )}
          <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span>{candidate.location}</span>
            </div>
            <div className="flex items-center gap-1">
              <Briefcase className="w-3 h-3" />
              <span>{candidate.experience}</span>
            </div>
            {candidate.hasResume && (
              <div className="flex items-center gap-1">
                <FileText className="w-3 h-3 text-success-500" />
                <span className="text-success-600">Resume</span>
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10" ref={menuRef}>
          <button
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            className="p-1 hover:bg-neutral-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="w-4 h-4 text-neutral-600" />
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-neutral-200 py-1 z-10">
              <button
                onClick={() => { onAction('view'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                View Full Profile
              </button>
              <button
                onClick={() => { onAction('edit'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <Edit className="w-4 h-4" />
                Edit Profile
              </button>
              <button
                onClick={() => { onAction('download'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
                disabled={!candidate.hasResume}
              >
                <Download className="w-4 h-4" />
                Download Resume
              </button>
              <button
                onClick={() => { onAction('ai-insights'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                AI Insights
              </button>
              <div className="border-t border-neutral-100 my-1"></div>
              <button
                onClick={() => { onAction('assign'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Assign Recruiter
              </button>
              <button
                onClick={() => { onAction('notes'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                Add Notes
              </button>
              <button
                onClick={() => { onAction('share'); setShowMenu(false); }}
                className="w-full px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Share Candidate
              </button>
            </div>
          )}
        </div>
      </div>

      {/* AI Score Highlight */}
      <div className="mb-4 p-4 bg-gradient-to-br from-ai-50 to-primary-50 rounded-xl border border-ai-200">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-ai-600" />
            <span className="text-sm font-semibold text-neutral-900">AI Career Score</span>
          </div>
          <span className={`text-2xl font-bold ${getScoreColor(candidate.aiScore)}`}>
            {candidate.aiScore}
          </span>
        </div>
        <div className="w-full h-2 bg-white rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${getScoreGradient(candidate.aiScore)} transition-all`}
            style={{ width: `${candidate.aiScore}%` }}
          ></div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-neutral-50 rounded-lg">
          <TrendingUp className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
          <p className="text-xs text-neutral-500 mb-1">Profile</p>
          <p className="text-sm font-bold text-neutral-900">{candidate.profileStrength}%</p>
        </div>
        <div className="text-center p-3 bg-neutral-50 rounded-lg">
          <Award className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
          <p className="text-xs text-neutral-500 mb-1">Skills</p>
          <p className="text-sm font-bold text-neutral-900">{candidate.skillScore.toFixed(1)}</p>
        </div>
        <div className="text-center p-3 bg-neutral-50 rounded-lg">
          <Sparkles className="w-4 h-4 text-neutral-400 mx-auto mb-1" />
          <p className="text-xs text-neutral-500 mb-1">Match</p>
          <p className="text-sm font-bold text-neutral-900">{candidate.matchReadiness}%</p>
        </div>
      </div>

      {/* Skills */}
      <div className="mb-3">
        <p className="text-xs font-medium text-neutral-500 mb-2">Top Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {candidate.topSkills.slice(0, 4).map((skill, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-primary-50 text-primary-700 rounded-md text-xs font-medium"
            >
              {skill}
            </span>
          ))}
          {candidate.topSkills.length > 4 && (
            <span className="px-2 py-1 bg-neutral-100 text-neutral-600 rounded-md text-xs font-medium">
              +{candidate.topSkills.length - 4}
            </span>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="space-y-2 pt-3 border-t border-neutral-100">
        <div className="flex items-center justify-between">
          <span className="px-2 py-1 bg-secondary-50 text-secondary-700 rounded-full text-xs font-medium">
            {candidate.careerLevel}
          </span>
          {candidate.availability && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              candidate.availability === 'Immediate' ? 'bg-success-50 text-success-700' :
              candidate.availability === '2 weeks' ? 'bg-warning-50 text-warning-700' :
              'bg-neutral-50 text-neutral-700'
            }`}>
              {candidate.availability}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-neutral-500">
          {candidate.recruiterOwner && (
            <div className="flex items-center gap-1">
              <UserPlus className="w-3 h-3" />
              <span>{candidate.recruiterOwner}</span>
            </div>
          )}
          {candidate.lastActive && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{candidate.lastActive}</span>
            </div>
          )}
        </div>
      </div>

      {/* Click overlay */}
      <button
        onClick={onSelect}
        className="absolute inset-0 w-full h-full rounded-xl"
        aria-label={`View ${candidate.name} profile`}
      ></button>
    </div>
  );
}
