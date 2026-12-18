/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cvrService } from '../services/cvrService';
import { VISIT_STATUS_META, formatTime } from './CvrBadges';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CvrCalendarView({ onSelectVisit, onScheduleDate, canCreate }) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const { startDate, endDate, calendarDays } = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0);
    const startOffset = firstOfMonth.getDay();
    const totalDays = lastOfMonth.getDate();

    const gridStart = new Date(year, month, 1 - startOffset);
    const cells = Math.ceil((startOffset + totalDays) / 7) * 7;
    const days = [];
    for (let i = 0; i < cells; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({
        date: d,
        iso,
        inCurrentMonth: d.getMonth() === month,
      });
    }
    return {
      startDate: days[0].iso,
      endDate: days[days.length - 1].iso,
      calendarDays: days,
    };
  }, [year, month]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await cvrService.getCalendarVisits(startDate, endDate);
        if (active) setVisits(res.data || []);
      } catch (err) {
        console.error('Failed to load calendar visits:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [startDate, endDate]);

  const visitsByDate = useMemo(() => {
    const map = {};
    for (const v of visits) {
      const key = String(v.visit_date).slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(v);
    }
    return map;
  }, [visits]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthLabel = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{monthLabel}</h2>
          {loading && <span className="text-xs text-slate-500">Loading...</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 auto-rows-fr">
        {calendarDays.map((cell) => {
          const dayVisits = visitsByDate[cell.iso] || [];
          const isToday = cell.iso === todayIso;
          return (
            <div
              key={cell.iso}
              className={`min-h-[112px] p-1.5 border-b border-r border-slate-100 dark:border-slate-800/80 flex flex-col gap-1 transition-colors ${
                cell.inCurrentMonth
                  ? 'bg-white dark:bg-slate-900'
                  : 'bg-slate-50/70 dark:bg-slate-950/40 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 text-xs font-medium rounded-full ${
                    isToday
                      ? 'bg-teal-600 text-white font-semibold'
                      : cell.inCurrentMonth
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {cell.date.getDate()}
                </span>
                {canCreate && cell.inCurrentMonth && (
                  <button
                    type="button"
                    onClick={() => onScheduleDate(cell.iso)}
                    title={`Schedule visit on ${cell.iso}`}
                    className="opacity-0 hover:opacity-100 focus:opacity-100 p-0.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1 overflow-y-auto max-h-[84px]">
                {dayVisits.map((visit) => {
                  const meta = VISIT_STATUS_META[visit.status] || VISIT_STATUS_META.SCHEDULED;
                  return (
                    <button
                      key={visit.id}
                      type="button"
                      onClick={() => onSelectVisit(visit.id)}
                      className={`w-full text-left px-1.5 py-1 rounded text-[11px] leading-tight border truncate transition hover:opacity-90 ${meta.cls}`}
                      title={`${visit.title} - ${visit.customer_name}`}
                    >
                      <span className="font-semibold">
                        {visit.start_time ? `${formatTime(visit.start_time)} ` : ''}
                      </span>
                      {visit.customer_name || visit.title}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
