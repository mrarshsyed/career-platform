import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
  fullPage?: boolean;
}

export function LoadingState({ message = 'Loading...', fullPage = false }: LoadingStateProps) {
  if (fullPage) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
          <p className="text-sm font-medium text-neutral-900">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6">
      <Loader2 className="w-12 h-12 text-primary-600 animate-spin mb-4" />
      <p className="text-sm font-medium text-neutral-900">{message}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-neutral-200 animate-pulse">
      <div className="flex items-center justify-between mb-5">
        <div className="flex-1">
          <div className="h-4 bg-neutral-200 rounded w-24 mb-2"></div>
          <div className="h-8 bg-neutral-200 rounded w-32"></div>
        </div>
        <div className="w-12 h-12 bg-neutral-200 rounded-lg"></div>
      </div>
      <div className="h-4 bg-neutral-200 rounded w-40"></div>
    </div>
  );
}

export function SkeletonTable() {
  return (
    <div className="bg-white rounded-lg shadow-md border border-neutral-200 overflow-hidden">
      <div className="p-6 border-b border-neutral-200 animate-pulse">
        <div className="h-6 bg-neutral-200 rounded w-48 mb-2"></div>
        <div className="h-4 bg-neutral-200 rounded w-64"></div>
      </div>
      <div className="p-6 space-y-4 animate-pulse">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-4 bg-neutral-200 rounded flex-1"></div>
            <div className="h-4 bg-neutral-200 rounded w-32"></div>
            <div className="h-4 bg-neutral-200 rounded w-24"></div>
          </div>
        ))}
      </div>
    </div>
  );
}
