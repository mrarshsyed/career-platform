import { Star, Plus, MoreVertical, Edit, Trash2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface SavedFilter {
  id: string;
  name: string;
  count: number;
  filters: any;
}

interface SavedFiltersProps {
  onApplyFilter: (filters: any) => void;
  onSaveFilter: (name: string, filters: any) => void;
  currentFilters: any;
}

export function SavedFilters({ onApplyFilter, onSaveFilter, currentFilters }: SavedFiltersProps) {
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([
    { id: '1', name: 'Senior Engineers (AI 90+)', count: 24, filters: { careerLevel: ['Senior'], aiScore: [90] } },
    { id: '2', name: 'Immediate Availability', count: 87, filters: { availability: ['Immediate'] } },
    { id: '3', name: 'High IQ Candidates', count: 45, filters: { iqScore: [130] } },
    { id: '4', name: 'Tech Leaders', count: 18, filters: { careerLevel: ['Lead', 'Principal'] } }
  ]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSave = () => {
    if (filterName.trim()) {
      onSaveFilter(filterName, currentFilters);
      setFilterName('');
      setShowSaveDialog(false);
    }
  };

  const handleDelete = (id: string) => {
    setSavedFilters(savedFilters.filter(f => f.id !== id));
    setActiveMenu(null);
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-warning-500" />
          <h3 className="font-semibold text-neutral-900">Saved Filters</h3>
        </div>
        <button
          onClick={() => setShowSaveDialog(true)}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-medium transition-colors"
        >
          <Plus className="w-3 h-3" />
          Save Current
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {savedFilters.map(filter => (
          <div key={filter.id} className="relative group">
            <button
              onClick={() => onApplyFilter(filter.filters)}
              className="flex items-center gap-2 px-3 py-1.5 bg-neutral-100 hover:bg-primary-50 border border-neutral-200 hover:border-primary-300 rounded-lg text-sm font-medium text-neutral-700 hover:text-primary-700 transition-all"
            >
              <span>{filter.name}</span>
              <span className="px-1.5 py-0.5 bg-neutral-200 text-neutral-600 rounded text-xs">
                {filter.count}
              </span>
            </button>

            <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity" ref={menuRef}>
              <button
                onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === filter.id ? null : filter.id); }}
                className="p-1 bg-white border border-neutral-300 rounded-md shadow-sm hover:bg-neutral-50"
              >
                <MoreVertical className="w-3 h-3 text-neutral-600" />
              </button>

              {activeMenu === filter.id && (
                <div className="absolute right-0 mt-1 w-32 bg-white rounded-lg shadow-lg border border-neutral-200 py-1 z-10">
                  <button
                    onClick={() => { /* Edit logic */ setActiveMenu(null); }}
                    className="w-full px-3 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center gap-2"
                  >
                    <Edit className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(filter.id)}
                    className="w-full px-3 py-1.5 text-left text-sm text-error-600 hover:bg-error-50 transition-colors flex items-center gap-2"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Save Filter Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-neutral-900 mb-4">Save Current Filter</h3>
            <input
              type="text"
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              placeholder="Enter filter name..."
              className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="flex-1 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!filterName.trim()}
                className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
