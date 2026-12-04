import { X, Mail, Tag, UserPlus, Download, Trash2, Sparkles, CheckCircle } from 'lucide-react';

interface BulkActionsBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onBulkAction: (action: string) => void;
}

export function BulkActionsBar({ selectedCount, onClearSelection, onBulkAction }: BulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
      <div className="bg-neutral-900 text-white rounded-2xl shadow-2xl px-6 py-4 flex items-center gap-6">
        <div className="flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-primary-400" />
          <span className="font-semibold">{selectedCount} candidate{selectedCount > 1 ? 's' : ''} selected</span>
        </div>

        <div className="w-px h-8 bg-neutral-700"></div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onBulkAction('ai-shortlist')}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-ai-600 to-primary-600 hover:from-ai-700 hover:to-primary-700 rounded-lg font-medium text-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            AI Shortlist
          </button>

          <button
            onClick={() => onBulkAction('assign')}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg font-medium text-sm transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Assign
          </button>

          <button
            onClick={() => onBulkAction('tag')}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg font-medium text-sm transition-colors"
          >
            <Tag className="w-4 h-4" />
            Tag
          </button>

          <button
            onClick={() => onBulkAction('email')}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg font-medium text-sm transition-colors"
          >
            <Mail className="w-4 h-4" />
            Email
          </button>

          <button
            onClick={() => onBulkAction('export')}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg font-medium text-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>

          <div className="w-px h-8 bg-neutral-700 mx-1"></div>

          <button
            onClick={() => onBulkAction('delete')}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-error-600 rounded-lg font-medium text-sm transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="w-px h-8 bg-neutral-700"></div>

        <button
          onClick={onClearSelection}
          className="p-2 hover:bg-neutral-800 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
