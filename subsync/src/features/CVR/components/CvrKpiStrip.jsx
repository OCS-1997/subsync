/* eslint-disable react/prop-types */
import { cn } from '@/lib/utils';

export default function CvrKpiStrip({ stats, activeKpi, onSelectKpi, loading }) {
  if (loading && !stats) {
    return (
      <div className="bg-white rounded-[12px] border border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-14 px-4 flex flex-col justify-center gap-1.5 animate-pulse">
            <div className="h-4 w-8 bg-slate-200 rounded" />
            <div className="h-2.5 w-16 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const items = [
    {
      id: 'total',
      label: 'All Visits',
      value: stats?.total_visits ?? 0,
      accent: 'text-slate-900',
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      value: stats?.upcoming_visits ?? 0,
      accent: 'text-blue-600',
    },
    {
      id: 'completed',
      label: 'Completed',
      value: stats?.completed_visits ?? 0,
      accent: 'text-emerald-600',
    },
    {
      id: 'pending_actions',
      label: 'My Pending',
      value: stats?.my_pending_actions ?? 0,
      accent: 'text-amber-600',
      dot: 'bg-amber-500',
    },
    {
      id: 'overdue',
      label: 'Overdue',
      value: stats?.overdue_actions ?? 0,
      accent: 'text-rose-600',
      dot: 'bg-rose-500',
    },
    {
      id: 'findings',
      label: 'Open Findings',
      value: stats?.open_findings ?? 0,
      accent: 'text-slate-900',
    },
  ];

  return (
    <div
      role="group"
      aria-label="Visit summary filters"
      className="bg-white rounded-[12px] border border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 overflow-hidden"
    >
      {items.map((item) => {
        const num = Number(item.value) || 0;
        const isZero = num === 0;
        const isActive = activeKpi === item.id;

        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectKpi(item.id)}
            className={cn(
              'relative h-14 px-4 text-left transition-colors flex flex-col justify-center',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600',
              isActive ? 'bg-slate-50/90' : 'hover:bg-slate-50/50'
            )}
          >
            {isActive && (
              <span
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
                aria-hidden="true"
              />
            )}
            <span className="flex items-center gap-1.5">
              {!isZero && item.dot && (
                <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', item.dot)} aria-hidden="true" />
              )}
              <span
                className={cn(
                  'text-[18px] font-semibold leading-none tabular-nums',
                  isZero ? 'text-slate-300' : item.accent
                )}
              >
                {num}
              </span>
            </span>
            <span
              className={cn(
                'text-[12px] mt-1 truncate leading-none',
                isActive ? 'text-slate-800 font-medium' : 'text-slate-500'
              )}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
