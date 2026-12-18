/* eslint-disable react/prop-types */
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CvrListSkeleton({ layoutMode = 'table' }) {
  if (layoutMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading visits">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-[12px] border border-slate-200 border-l-4 border-l-slate-200 p-4 space-y-4 animate-pulse"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-3/4 bg-slate-200 rounded" />
                <div className="h-3 w-1/2 bg-slate-100 rounded" />
              </div>
              <div className="h-5 w-20 bg-slate-100 rounded-full" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <div className="h-3.5 w-32 bg-slate-100 rounded" />
              <div className="h-5 w-24 bg-slate-100 rounded-md" />
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="h-2 w-full bg-slate-100 rounded-full" />
              <div className="flex items-center justify-between pt-1">
                <div className="flex -space-x-1.5">
                  <div className="w-6 h-6 rounded-full bg-slate-200" />
                  <div className="w-6 h-6 rounded-full bg-slate-100" />
                </div>
                <div className="h-7 w-24 bg-slate-200 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[12px] border border-slate-200 overflow-hidden" aria-busy="true" aria-label="Loading visits">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-3 bg-slate-200 rounded w-20 animate-pulse" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="px-4 py-3.5 flex items-center gap-4 animate-pulse">
            <div className="w-4 h-4 rounded bg-slate-200 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-56 bg-slate-200 rounded" />
              <div className="h-3 w-36 bg-slate-100 rounded" />
            </div>
            <div className="h-4 w-28 bg-slate-100 rounded hidden sm:block" />
            <div className="h-6 w-24 bg-slate-100 rounded-full hidden md:block" />
            <div className="h-7 w-24 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CvrEmptyState({ hasFilters, onClearFilters, canCreate, onSchedule }) {
  return (
    <div className="bg-white rounded-[12px] border border-slate-200 px-6 py-14 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Lightweight inline SVG illustration */}
      <svg
        viewBox="0 0 120 96"
        className="w-28 h-22 mx-auto mb-4 text-blue-600"
        fill="none"
        aria-hidden="true"
      >
        <rect x="14" y="18" width="92" height="64" rx="12" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
        <path d="M14 34H106" stroke="#BFDBFE" strokeWidth="2" />
        <rect x="34" y="10" width="8" height="14" rx="4" fill="#2563EB" />
        <rect x="78" y="10" width="8" height="14" rx="4" fill="#2563EB" />
        <rect x="28" y="46" width="38" height="8" rx="4" fill="#93C5FD" />
        <rect x="28" y="60" width="24" height="6" rx="3" fill="#BFDBFE" />
        <circle cx="86" cy="58" r="12" fill="#2563EB" />
        <path d="M81 58L84.5 61.5L91.5 54.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <h3 className="text-base font-semibold text-slate-900">
        {hasFilters ? 'No visits match your filters' : 'No visits yet — Schedule your first visit'}
      </h3>
      <p className="text-sm text-slate-500 max-w-md mx-auto mt-1.5">
        {hasFilters
          ? 'Try adjusting your search query, status, or date range to find what you are looking for.'
          : 'Keep track of customer meetings, capture discussion notes, and assign follow-up actions in one place.'}
      </p>

      <div className="mt-5">
        {hasFilters ? (
          <Button type="button" variant="outline" onClick={onClearFilters} className="rounded-lg">
            Clear all filters
          </Button>
        ) : (
          canCreate && (
            <Button
              type="button"
              onClick={onSchedule}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Schedule your first visit
            </Button>
          )
        )}
      </div>
    </div>
  );
}

export function CvrErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="bg-rose-50/70 border border-rose-200 rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-rose-900">Unable to load customer visits</h3>
          <p className="text-xs text-rose-700 mt-0.5">
            {message || 'Something went wrong while fetching visit data. Please try again.'}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="border-rose-300 bg-white text-rose-700 hover:bg-rose-50 shrink-0 rounded-lg"
      >
        <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
        Retry
      </Button>
    </div>
  );
}
