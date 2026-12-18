/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import {
  Edit3,
  Check,
  X,
  GripVertical,
  AlertCircle,
  Lock,
  Plus,
  CheckSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { cvrService } from '../../services/cvrService';

function isWeakAgenda(agendaText) {
  if (!agendaText) return true;
  const trimmed = String(agendaText).trim().toLowerCase();
  if (trimmed.length < 15) return true;
  return ['tbd', 'n/a', 'na', 'none', 'test', 'no agenda', 'meeting'].includes(trimmed);
}

function parseAgendaItems(agendaText) {
  if (!agendaText) return [];
  return String(agendaText)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const match = line.match(/^(?:[-*•]\s*)?(?:\[(\d+\s*min)\]\s*)?(.*)$/i);
      return {
        id: `ag-${idx}`,
        duration: match?.[1] || '10 min',
        text: match?.[2] || line,
        done: false,
      };
    });
}

export default function CvrOverviewTab({
  visit,
  canUpdate = false,
  onVisitUpdated,
  onPrepProgressChange,
}) {
  const prepStorageKey = `cvr_prep_${visit.id}`;
  const notesStorageKey = `cvr_private_prep_notes_${visit.id}`;
  const pointAnswersKey = `cvr_point_answers_${visit.id}`;
  const agendaStorageKey = `cvr_agenda_items_${visit.id}`;

  // Purpose edit-in-place
  const [editingPurpose, setEditingPurpose] = useState(false);
  const [purposeDraft, setPurposeDraft] = useState(visit.purpose || visit.title || '');
  const [savingPurpose, setSavingPurpose] = useState(false);

  // Agenda checklist with drag-to-reorder
  const [agendaItems, setAgendaItems] = useState(() => {
    try {
      const saved = localStorage.getItem(agendaStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return parseAgendaItems(visit.agenda);
  });
  const [newAgendaItem, setNewAgendaItem] = useState('');
  const [newAgendaDuration, setNewAgendaDuration] = useState('10 min');
  const [dragIdx, setDragIdx] = useState(null);

  // Discussion point answers
  const [pointAnswers, setPointAnswers] = useState(() => {
    try {
      const saved = localStorage.getItem(pointAnswersKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Preparation checklist
  const [prepChecks, setPrepChecks] = useState(() => {
    try {
      const saved = localStorage.getItem(prepStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      docs_ready: false,
      history_reviewed: false,
      attendees_confirmed: false,
    };
  });

  // Private prep notes with autosave
  const [prepNotes, setPrepNotes] = useState(() => {
    try {
      return localStorage.getItem(notesStorageKey) || '';
    } catch {
      return '';
    }
  });
  const [notesSavedAt, setNotesSavedAt] = useState('');

  useEffect(() => {
    setPurposeDraft(visit.purpose || visit.title || '');
  }, [visit.purpose, visit.title]);

  useEffect(() => {
    try {
      localStorage.setItem(agendaStorageKey, JSON.stringify(agendaItems));
    } catch {
      // ignore
    }
  }, [agendaItems, agendaStorageKey]);

  useEffect(() => {
    const values = Object.values(prepChecks);
    const doneCount = values.filter(Boolean).length;
    const pct = Math.round((doneCount / values.length) * 100);
    onPrepProgressChange?.(pct);
    try {
      localStorage.setItem(prepStorageKey, JSON.stringify(prepChecks));
    } catch {
      // ignore
    }
  }, [prepChecks, prepStorageKey, onPrepProgressChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(notesStorageKey, prepNotes);
        if (prepNotes) {
          setNotesSavedAt(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          );
        }
      } catch {
        // ignore
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [prepNotes, notesStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(pointAnswersKey, JSON.stringify(pointAnswers));
    } catch {
      // ignore
    }
  }, [pointAnswers, pointAnswersKey]);

  const handleSavePurpose = async () => {
    if (!purposeDraft.trim()) return;
    setSavingPurpose(true);
    try {
      await cvrService.updateVisit(visit.id, {
        purpose: purposeDraft.trim(),
        title: purposeDraft.trim(),
      });
      toast.success('Visit purpose updated');
      setEditingPurpose(false);
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update purpose');
    } finally {
      setSavingPurpose(false);
    }
  };

  const handleDropAgenda = (dropIdx) => {
    if (dragIdx === null || dragIdx === dropIdx) return;
    setAgendaItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(dropIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
  };

  const handleAddAgendaItem = (e) => {
    e.preventDefault();
    if (!newAgendaItem.trim()) return;
    setAgendaItems((prev) => [
      ...prev,
      {
        id: `ag-${Date.now()}`,
        duration: newAgendaDuration,
        text: newAgendaItem.trim(),
        done: false,
      },
    ]);
    setNewAgendaItem('');
  };

  const weakAgenda = isWeakAgenda(visit.agenda) && agendaItems.length === 0;
  const discussionPoints = Array.isArray(visit.expected_discussion_points)
    ? visit.expected_discussion_points
    : [];

  const prepItems = [
    { key: 'docs_ready', label: 'Documents & deck ready to bring' },
    { key: 'history_reviewed', label: 'Previous customer history reviewed' },
    { key: 'attendees_confirmed', label: 'Internal & client attendees confirmed' },
  ];
  const prepDoneCount = prepItems.filter((i) => prepChecks[i.key]).length;
  const prepPct = Math.round((prepDoneCount / prepItems.length) * 100);

  return (
    <div className="space-y-4">
      {/* Highlighted Purpose Card with Edit-in-Place */}
      <section className="bg-blue-50/50 rounded-[12px] border border-blue-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-blue-700">
            Visit Purpose
          </h2>
          {canUpdate && !editingPurpose && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditingPurpose(true)}
              className="h-7 px-2 text-xs text-blue-700 hover:bg-blue-100/70 rounded-lg gap-1"
            >
              <Edit3 className="w-3 h-3" />
              Edit
            </Button>
          )}
        </div>

        {editingPurpose ? (
          <div className="space-y-2">
            <textarea
              rows={2}
              value={purposeDraft}
              onChange={(e) => setPurposeDraft(e.target.value)}
              className="w-full p-2.5 text-[14px] rounded-lg border border-blue-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditingPurpose(false);
                  setPurposeDraft(visit.purpose || visit.title || '');
                }}
                className="h-7 text-xs"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={savingPurpose}
                onClick={handleSavePurpose}
                className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                {savingPurpose ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-[15px] font-medium text-slate-900 leading-relaxed">
            {visit.purpose || visit.title || 'No purpose specified.'}
          </p>
        )}
      </section>

      {/* Agenda Checklist with Timings & Drag-to-Reorder */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-slate-900">Agenda</h2>
          <span className="text-xs text-slate-400">Drag items to reorder</span>
        </div>

        {weakAgenda && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 flex items-center gap-2 text-xs text-amber-800">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Add a clearer agenda so attendees know what to prepare.</span>
          </div>
        )}

        {agendaItems.length > 0 ? (
          <ul className="space-y-2">
            {agendaItems.map((item, idx) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropAgenda(idx)}
                className={cn(
                  'flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white transition-colors',
                  dragIdx === idx && 'opacity-50'
                )}
              >
                <GripVertical
                  className="w-4 h-4 text-slate-400 cursor-grab shrink-0"
                  aria-hidden="true"
                />
                <Checkbox
                  aria-label={`Mark ${item.text} complete`}
                  checked={item.done}
                  onCheckedChange={(checked) =>
                    setAgendaItems((prev) =>
                      prev.map((a) => (a.id === item.id ? { ...a, done: Boolean(checked) } : a))
                    )
                  }
                />
                <span
                  className={cn(
                    'flex-1 text-[14px]',
                    item.done ? 'line-through text-slate-400' : 'text-slate-800'
                  )}
                >
                  {item.text}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium shrink-0 tabular-nums">
                  {item.duration}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-slate-500">No structured agenda items yet.</p>
        )}

        <form onSubmit={handleAddAgendaItem} className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="text"
            value={newAgendaItem}
            onChange={(e) => setNewAgendaItem(e.target.value)}
            placeholder="Add agenda item..."
            className="flex-1 min-w-[180px] h-8 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <select
            aria-label="Agenda item duration"
            value={newAgendaDuration}
            onChange={(e) => setNewAgendaDuration(e.target.value)}
            className="h-8 px-2 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="5 min">5 min</option>
            <option value="10 min">10 min</option>
            <option value="15 min">15 min</option>
            <option value="30 min">30 min</option>
          </select>
          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs rounded-lg gap-1">
            <Plus className="w-3.5 h-3.5" />
            Add
          </Button>
        </form>
      </section>

      {/* Expected Discussion Points + Inline Outcome Capture */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <h2 className="text-[16px] font-semibold text-slate-900">
          Expected Discussion Points
        </h2>
        {discussionPoints.length === 0 ? (
          <p className="text-[14px] text-slate-500">
            No expected discussion points listed for this visit.
          </p>
        ) : (
          <ol className="space-y-3">
            {discussionPoints.map((pt, idx) => {
              const label = typeof pt === 'string' ? pt : pt.point || pt.title || '';
              return (
                <li
                  key={idx}
                  className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/40"
                >
                  <div className="flex items-start gap-2.5 text-[14px] font-medium text-slate-800">
                    <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{label}</span>
                  </div>
                  <input
                    type="text"
                    aria-label={`Outcome for point ${idx + 1}`}
                    value={pointAnswers[idx] || ''}
                    onChange={(e) =>
                      setPointAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                    }
                    placeholder="Capture answer / outcome after the meeting..."
                    className="w-full h-8 px-3 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Preparation Checklist + Private Prep Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-slate-900 flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-blue-600" />
              Preparation Checklist
            </h2>
            <span className="text-xs font-semibold text-blue-600 tabular-nums">{prepPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${prepPct}%` }}
            />
          </div>
          <ul className="space-y-2.5 pt-1">
            {prepItems.map((item) => (
              <li key={item.key} className="flex items-center gap-2.5">
                <Checkbox
                  id={`prep-${item.key}`}
                  checked={Boolean(prepChecks[item.key])}
                  onCheckedChange={(checked) =>
                    setPrepChecks((prev) => ({ ...prev, [item.key]: Boolean(checked) }))
                  }
                />
                <label
                  htmlFor={`prep-${item.key}`}
                  className={cn(
                    'text-[13px] cursor-pointer select-none',
                    prepChecks[item.key] ? 'line-through text-slate-400' : 'text-slate-700'
                  )}
                >
                  {item.label}
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-slate-400" />
              Prep Notes (Private)
            </h2>
            <span className="text-[11px] text-slate-400">
              {notesSavedAt ? `Autosaved ${notesSavedAt}` : 'Autosaves locally'}
            </span>
          </div>
          <textarea
            rows={4}
            aria-label="Private preparation notes"
            value={prepNotes}
            onChange={(e) => setPrepNotes(e.target.value)}
            placeholder="Jot down private talking points, pricing reminders, or questions..."
            className="w-full p-3 text-[13px] rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </section>
      </div>
    </div>
  );
}
