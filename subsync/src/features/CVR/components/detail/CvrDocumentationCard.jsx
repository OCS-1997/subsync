/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import {
  FileText,
  Mic,
  Paperclip,
  Sparkles,
  CheckCircle2,
  Edit3,
  Clock,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { cvrService } from '../../services/cvrService';
import { formatVisitDate } from '../CvrBadges';
import { hasVisitStarted } from './CvrDetailHeader';

const TEMPLATES = {
  Discovery: {
    summary: 'Current challenges:\n- \n\nRequirements & timeline:\n- \n\nBudget & stakeholders:\n- ',
    decisions: 'Next step agreed: Technical deep-dive on ',
  },
  Kickoff: {
    summary: 'Project scope & milestones reviewed:\n- \n\nRoles & responsibilities:\n- \n\nRisks & dependencies:\n- ',
    decisions: 'Target go-live date confirmed: ',
  },
  Review: {
    summary: 'Account health & usage review:\n- \n\nOpen support items:\n- \n\nExpansion / renewal opportunities:\n- ',
    decisions: 'Action plan agreed for next quarter: ',
  },
};

export default function CvrDocumentationCard({
  visit,
  canDocument = false,
  onSaved,
  onDirtyChange,
}) {
  const draftKey = `cvr_doc_draft_${visit.id}`;
  const attachmentsKey = `cvr_doc_attachments_${visit.id}`;
  const isDocumented = Boolean(visit.discussion_summary);
  const visitStarted = hasVisitStarted(visit);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [attachments, setAttachments] = useState(() => {
    try {
      const saved = localStorage.getItem(attachmentsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState(() => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) return JSON.parse(savedDraft);
    } catch {
      // ignore
    }
    return {
      discussion_summary: visit.discussion_summary || '',
      key_decisions: visit.key_decisions || '',
      customer_feedback: visit.customer_feedback || '',
      outcome: visit.outcome || '',
      status: visit.status === 'SCHEDULED' ? 'COMPLETED' : visit.status,
      attendance: (visit.participants || []).map((p) => ({
        username: p.username,
        name: p.name || p.username,
        attendance_status: p.attendance_status || 'INVITED',
      })),
    };
  });

  // Autosave draft
  useEffect(() => {
    if (!isEditing) return;
    const isDirty =
      form.discussion_summary !== (visit.discussion_summary || '') ||
      form.key_decisions !== (visit.key_decisions || '') ||
      form.customer_feedback !== (visit.customer_feedback || '');
    onDirtyChange?.(isDirty);

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(form));
      } catch {
        // ignore
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [form, isEditing, draftKey, visit, onDirtyChange]);

  useEffect(() => {
    try {
      localStorage.setItem(attachmentsKey, JSON.stringify(attachments));
    } catch {
      // ignore
    }
  }, [attachments, attachmentsKey]);

  const applyTemplate = (name) => {
    const tpl = TEMPLATES[name];
    if (!tpl) return;
    setForm((prev) => ({
      ...prev,
      discussion_summary: prev.discussion_summary
        ? `${prev.discussion_summary}\n\n${tpl.summary}`
        : tpl.summary,
      key_decisions: prev.key_decisions || tpl.decisions,
    }));
    toast.success(`${name} template applied`);
  };

  const handleVoiceNote = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.info('Voice dictation is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    setRecording(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setForm((prev) => ({
          ...prev,
          discussion_summary: prev.discussion_summary
            ? `${prev.discussion_summary}\n${transcript}`
            : transcript,
        }));
      }
    };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);
    recognition.start();
  };

  const handleAttachmentSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((f) => ({
        id: `${f.name}-${Date.now()}`,
        name: f.name,
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
      })),
    ]);
    toast.success(`${files.length} attachment(s) added`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await cvrService.documentVisit(visit.id, {
        discussion_summary: form.discussion_summary,
        key_decisions: form.key_decisions,
        customer_feedback: form.customer_feedback,
        outcome: form.outcome || null,
        status: form.status,
        attendance: form.attendance.map(({ username, attendance_status }) => ({
          username,
          attendance_status,
        })),
      });
      localStorage.removeItem(draftKey);
      onDirtyChange?.(false);
      setIsEditing(false);
      toast.success('Meeting documentation saved');
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save documentation');
    } finally {
      setSaving(false);
    }
  };

  // Empty State before documenting
  if (!isDocumented && !isEditing) {
    return (
      <div className="bg-white rounded-[12px] border border-slate-200 p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <svg viewBox="0 0 120 90" className="w-24 h-20 mx-auto" fill="none" aria-hidden="true">
          <rect x="18" y="10" width="84" height="70" rx="10" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
          <rect x="32" y="26" width="56" height="7" rx="3.5" fill="#93C5FD" />
          <rect x="32" y="40" width="42" height="6" rx="3" fill="#BFDBFE" />
          <rect x="32" y="52" width="48" height="6" rx="3" fill="#BFDBFE" />
          <circle cx="88" cy="64" r="14" fill="#2563EB" />
          <path d="M83 64L86.5 67.5L93.5 60.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div className="space-y-1">
          <h2 className="text-[16px] font-semibold text-slate-900">
            Ready to document this meeting?
          </h2>
          <p className="text-[14px] text-slate-500 max-w-md mx-auto">
            {visitStarted
              ? 'Capture discussion summary, key decisions, customer feedback, and attendance.'
              : 'Meeting documentation unlocks once the scheduled start time begins.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            disabled={!canDocument || !visitStarted}
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm gap-1.5"
          >
            <FileText className="w-4 h-4" />
            Document Meeting
          </Button>
          {!visitStarted && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2.5 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5" />
              Available at meeting start time
            </span>
          )}
        </div>
      </div>
    );
  }

  // Read-only Documented View (separate cards/sections)
  if (isDocumented && !isEditing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {visit.documented_at &&
              `Documented by ${visit.documented_by_name || visit.documented_by} on ${formatVisitDate(
                visit.documented_at
              )}`}
          </div>
          {canDocument && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="h-8 text-xs rounded-lg gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Documentation
            </Button>
          )}
        </div>

        <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
            Discussion Summary
          </h3>
          <p className="text-[14px] text-slate-800 whitespace-pre-line leading-relaxed">
            {visit.discussion_summary}
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
              Key Decisions
            </h3>
            <p className="text-[14px] text-slate-700 whitespace-pre-line">
              {visit.key_decisions || 'No key decisions recorded.'}
            </p>
          </section>

          <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
              Customer Feedback
            </h3>
            <p className="text-[14px] text-slate-700 whitespace-pre-line">
              {visit.customer_feedback || 'No customer feedback recorded.'}
            </p>
          </section>
        </div>

        <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
            Attachments ({attachments.length})
          </h3>
          {attachments.length === 0 ? (
            <p className="text-sm text-slate-400">No files attached.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <li
                  key={att.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                >
                  <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                  <span>{att.name}</span>
                  <span className="text-slate-400">({att.sizeKb} KB)</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // Edit / Create Documentation Form
  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4"
    >
      {/* Quick Options Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 mr-1">Templates:</span>
          {Object.keys(TEMPLATES).map((tpl) => (
            <Button
              key={tpl}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyTemplate(tpl)}
              className="h-7 px-2.5 text-xs rounded-lg gap-1"
            >
              <Sparkles className="w-3 h-3 text-blue-600" />
              {tpl}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleVoiceNote}
            className={cn(
              'h-7 px-2.5 text-xs rounded-lg gap-1',
              recording && 'border-rose-300 bg-rose-50 text-rose-700'
            )}
          >
            <Mic className="w-3 h-3" />
            {recording ? 'Listening...' : 'Voice note'}
          </Button>
          <label className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
            <Paperclip className="w-3 h-3" />
            Attach
            <input type="file" multiple className="sr-only" onChange={handleAttachmentSelect} />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="doc-outcome" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Outcome
          </label>
          <select
            id="doc-outcome"
            value={form.outcome}
            onChange={(e) => setForm((p) => ({ ...p, outcome: e.target.value }))}
            className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white"
          >
            <option value="">Select outcome...</option>
            <option value="POSITIVE">Positive</option>
            <option value="DEAL_PROGRESSED">Deal Progressed</option>
            <option value="FOLLOW_UP_REQUIRED">Follow-up Required</option>
            <option value="NEUTRAL">Neutral</option>
            <option value="NEEDS_ATTENTION">Needs Attention</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>
        <div>
          <label htmlFor="doc-status" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Visit Status
          </label>
          <select
            id="doc-status"
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white"
          >
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="doc-summary" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
          Discussion Summary
        </label>
        <textarea
          id="doc-summary"
          rows={5}
          value={form.discussion_summary}
          onChange={(e) => setForm((p) => ({ ...p, discussion_summary: e.target.value }))}
          placeholder="Write meeting summary..."
          className="w-full p-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="doc-decisions" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Key Decisions
          </label>
          <textarea
            id="doc-decisions"
            rows={3}
            value={form.key_decisions}
            onChange={(e) => setForm((p) => ({ ...p, key_decisions: e.target.value }))}
            placeholder="Decisions & agreements..."
            className="w-full p-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div>
          <label htmlFor="doc-feedback" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            Customer Feedback
          </label>
          <textarea
            id="doc-feedback"
            rows={3}
            value={form.customer_feedback}
            onChange={(e) => setForm((p) => ({ ...p, customer_feedback: e.target.value }))}
            placeholder="Sentiment & feedback..."
            className="w-full p-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((att) => (
            <span
              key={att.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700"
            >
              <Paperclip className="w-3 h-3" />
              {att.name}
              <button
                type="button"
                aria-label={`Remove ${att.name}`}
                onClick={() => setAttachments((p) => p.filter((a) => a.id !== att.id))}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-400">Draft autosaves automatically</span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsEditing(false);
              onDirtyChange?.(false);
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Documentation'}
          </Button>
        </div>
      </div>
    </form>
  );
}
