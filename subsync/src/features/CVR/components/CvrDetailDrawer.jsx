/* eslint-disable react/prop-types */
import { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Building2,
  User,
  Mail,
  Phone,
  FileText,
  ListChecks,
  Sparkles,
  FolderOpen,
  Plus,
  CheckCircle2,
  ExternalLink,
  Save,
  ArrowUpRight,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { cvrService } from '../services/cvrService';
import {
  SmartVisitStatusBadge,
  MeetingModeBadge,
  OutcomeBadge,
  PriorityBadge,
  FindingTypeBadge,
  ACTION_STATUS_META,
  formatVisitDate,
  formatTime,
  getInitials,
  isActionOverdue,
  getFullVisitDateTime,
} from './CvrBadges';

const TABS = [
  { id: 'overview', label: 'Overview', Icon: Calendar },
  { id: 'notes', label: 'Discussion notes', Icon: FileText },
  { id: 'actions', label: 'Actions', Icon: ListChecks },
  { id: 'findings', label: 'Findings', Icon: Sparkles },
  { id: 'documents', label: 'Documents', Icon: FolderOpen },
];

export default function CvrDetailDrawer({
  visitId,
  initialTab = 'overview',
  open,
  onOpenChange,
  users = [],
  canUpdate = false,
  canDocument = false,
  canAssignActions = false,
  canPromoteOpp = false,
  onOpenFullPage,
  onEditVisit,
  onVisitUpdated,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [visit, setVisit] = useState(null);
  const [loading, setLoading] = useState(false);

  // Discussion notes form
  const [notesForm, setNotesForm] = useState({
    discussion_summary: '',
    key_decisions: '',
    customer_feedback: '',
    outcome: '',
    status: 'COMPLETED',
  });
  const [savingNotes, setSavingNotes] = useState(false);

  // Inline Add Action
  const [actionTitle, setActionTitle] = useState('');
  const [actionOwner, setActionOwner] = useState('');
  const [actionDueDate, setActionDueDate] = useState('');
  const [addingAction, setAddingAction] = useState(false);

  // Inline Add Finding
  const [findingTitle, setFindingTitle] = useState('');
  const [findingType, setFindingType] = useState('OPPORTUNITY');
  const [addingFinding, setAddingFinding] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab || 'overview');
    }
  }, [open, initialTab]);

  const loadDetail = useCallback(async () => {
    if (!visitId || !open) return;
    setLoading(true);
    try {
      const res = await cvrService.getVisitById(visitId);
      const v = res.data;
      setVisit(v);
      setNotesForm({
        discussion_summary: v.discussion_summary || '',
        key_decisions: v.key_decisions || '',
        customer_feedback: v.customer_feedback || '',
        outcome: v.outcome || '',
        status: v.status === 'SCHEDULED' ? 'COMPLETED' : v.status,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load visit details');
    } finally {
      setLoading(false);
    }
  }, [visitId, open]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!visit) return;
    setSavingNotes(true);
    try {
      const res = await cvrService.documentVisit(visit.id, {
        ...notesForm,
        outcome: notesForm.outcome || null,
      });
      setVisit(res.data);
      toast.success('Discussion notes saved');
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddAction = async (e) => {
    e.preventDefault();
    if (!actionTitle.trim() || !visit) return;
    setAddingAction(true);
    try {
      await cvrService.addFollowUpAction(visit.id, {
        title: actionTitle.trim(),
        assigned_to: actionOwner || visit.created_by,
        due_date: actionDueDate || null,
        priority: 'MEDIUM',
        sync_to_task: true,
      });
      setActionTitle('');
      setActionDueDate('');
      toast.success('Follow-up action added');
      await loadDetail();
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add action');
    } finally {
      setAddingAction(false);
    }
  };

  const handleActionStatusChange = async (action, status) => {
    if (!visit) return;
    try {
      await cvrService.updateFollowUpAction(visit.id, action.id, { status });
      toast.success('Action updated');
      await loadDetail();
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update action');
    }
  };

  const handleAddFinding = async (e) => {
    e.preventDefault();
    if (!findingTitle.trim() || !visit) return;
    setAddingFinding(true);
    try {
      await cvrService.addFinding(visit.id, {
        finding_type: findingType,
        title: findingTitle.trim(),
        severity: 'MEDIUM',
      });
      setFindingTitle('');
      toast.success('Finding added');
      await loadDetail();
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add finding');
    } finally {
      setAddingFinding(false);
    }
  };

  const handlePromoteFinding = async (findingId) => {
    if (!visit) return;
    try {
      const res = await cvrService.promoteFindingToOpportunity(visit.id, findingId);
      toast.success(res.message || 'Promoted to Opportunity');
      await loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to promote finding');
    }
  };

  const actions = visit?.follow_up_actions || visit?.actions || [];
  const findings = visit?.findings || [];
  const participants = visit?.participants || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 w-full max-w-2xl h-full max-h-screen rounded-none sm:rounded-l-2xl p-0 flex flex-col gap-0 border-l border-slate-200 bg-white shadow-2xl"
        aria-describedby={undefined}
      >
        {/* Header */}
        <div className="px-6 pr-12 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {visit?.visit_code && (
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {visit.visit_code}
                </span>
              )}
              {visit && <SmartVisitStatusBadge visit={visit} />}
              {visit?.outcome && <OutcomeBadge outcome={visit.outcome} />}
            </div>
            <DialogTitle className="text-lg font-semibold text-slate-900 truncate">
              {visit ? visit.purpose || visit.title : 'Loading visit...'}
            </DialogTitle>
            {visit && (
              <p className="text-xs text-slate-500 truncate">
                {visit.customer_name} · {getFullVisitDateTime(visit.visit_date, visit.start_time, visit.end_time)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {visit && onOpenFullPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenFullPage(visit.id)}
                className="h-8 text-xs rounded-lg gap-1"
              >
                Full page
                <ExternalLink className="w-3 h-3" />
              </Button>
            )}
            {visit && canUpdate && onEditVisit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditVisit(visit)}
                className="h-8 text-xs rounded-lg"
              >
                Edit
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Visit detail sections"
          className="px-6 border-b border-slate-200 flex items-center gap-1 overflow-x-auto shrink-0 bg-slate-50/70"
        >
          {TABS.map((tab) => {
            const Icon = tab.Icon;
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === 'actions'
                ? actions.length
                : tab.id === 'findings'
                ? findings.length
                : null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                  isActive
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {tab.label}
                {badgeCount !== null && badgeCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-slate-200/80 text-slate-700 tabular-nums">
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading || !visit ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-5 w-48 bg-slate-200 rounded" />
              <div className="h-24 w-full bg-slate-100 rounded-xl" />
              <div className="h-24 w-full bg-slate-100 rounded-xl" />
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-[12px] border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Customer & Contact
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{visit.customer_name}</div>
                  {visit.contact_name && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {visit.contact_name}
                    </div>
                  )}
                  {visit.contact_email && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {visit.contact_email}
                    </div>
                  )}
                  {visit.contact_phone && (
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {visit.contact_phone}
                    </div>
                  )}
                </div>

                <div className="rounded-[12px] border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Schedule & Mode
                  </div>
                  <div className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatVisitDate(visit.visit_date)}
                    {visit.start_time ? ` · ${formatTime(visit.start_time)}` : ''}
                  </div>
                  <MeetingModeBadge mode={visit.meeting_mode} />
                  {visit.location_details && (
                    <div className="text-xs text-slate-600 flex items-start gap-1.5 pt-1">
                      {visit.meeting_mode === 'ONLINE' ? (
                        <Video className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      ) : visit.meeting_mode === 'OCS_OFFICE' ? (
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                      )}
                      <span className="break-words">{visit.location_details}</span>
                    </div>
                  )}
                </div>
              </div>

              {visit.agenda && (
                <div className="rounded-[12px] border border-slate-200 p-4 space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Agenda
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line">{visit.agenda}</p>
                </div>
              )}

              <div className="rounded-[12px] border border-slate-200 p-4 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Host & Attendees ({participants.length + 1})
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-medium border border-blue-200">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center">
                      {getInitials(visit.created_by_name || visit.created_by)}
                    </span>
                    {visit.created_by_name || visit.created_by} (Host)
                  </span>
                  {participants.map((p) => (
                    <span
                      key={p.username}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-300 text-slate-800 text-[10px] flex items-center justify-center">
                        {getInitials(p.name || p.username)}
                      </span>
                      {p.name || p.username}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : activeTab === 'notes' ? (
            <form onSubmit={handleSaveNotes} className="space-y-4">
              <div>
                <label htmlFor="drawer-summary" className="block text-xs font-semibold text-slate-700 mb-1">
                  Discussion Summary
                </label>
                <textarea
                  id="drawer-summary"
                  rows={4}
                  disabled={!canDocument}
                  value={notesForm.discussion_summary}
                  onChange={(e) => setNotesForm((p) => ({ ...p, discussion_summary: e.target.value }))}
                  placeholder="Capture what was discussed, customer pain points, and next steps..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="drawer-decisions" className="block text-xs font-semibold text-slate-700 mb-1">
                  Key Decisions
                </label>
                <textarea
                  id="drawer-decisions"
                  rows={3}
                  disabled={!canDocument}
                  value={notesForm.key_decisions}
                  onChange={(e) => setNotesForm((p) => ({ ...p, key_decisions: e.target.value }))}
                  placeholder="Agreed commitments, timelines, or commercial terms..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="drawer-outcome" className="block text-xs font-semibold text-slate-700 mb-1">
                    Outcome
                  </label>
                  <select
                    id="drawer-outcome"
                    disabled={!canDocument}
                    value={notesForm.outcome}
                    onChange={(e) => setNotesForm((p) => ({ ...p, outcome: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 px-3 text-sm bg-white"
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
                  <label htmlFor="drawer-status" className="block text-xs font-semibold text-slate-700 mb-1">
                    Visit Status
                  </label>
                  <select
                    id="drawer-status"
                    disabled={!canDocument}
                    value={notesForm.status}
                    onChange={(e) => setNotesForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full h-9 rounded-lg border border-slate-200 px-3 text-sm bg-white"
                  >
                    <option value="COMPLETED">Completed</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="SCHEDULED">Scheduled</option>
                  </select>
                </div>
              </div>

              {canDocument && (
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={savingNotes}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    {savingNotes ? 'Saving...' : 'Save Discussion Notes'}
                  </Button>
                </div>
              )}
            </form>
          ) : activeTab === 'actions' ? (
            <div className="space-y-4">
              {canAssignActions && (
                <form
                  onSubmit={handleAddAction}
                  className="bg-slate-50 border border-slate-200 rounded-[12px] p-3.5 space-y-2.5"
                >
                  <div className="text-xs font-semibold text-slate-700">Inline Add Action</div>
                  <input
                    type="text"
                    required
                    value={actionTitle}
                    onChange={(e) => setActionTitle(e.target.value)}
                    placeholder="What needs to be done?"
                    className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Action owner"
                      value={actionOwner}
                      onChange={(e) => setActionOwner(e.target.value)}
                      className="flex-1 min-w-[140px] h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="">Owner (Default: Host)</option>
                      {users.map((u) => (
                        <option key={u.username} value={u.username}>
                          {u.name || u.username}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      aria-label="Due date"
                      value={actionDueDate}
                      onChange={(e) => setActionDueDate(e.target.value)}
                      className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={addingAction}
                      className="h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add action
                    </Button>
                  </div>
                </form>
              )}

              {actions.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500">
                  No follow-up actions recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-[12px] overflow-hidden">
                  {actions.map((act) => {
                    const overdue = isActionOverdue(act);
                    return (
                      <div
                        key={act.id}
                        className={cn(
                          'p-3.5 flex items-center justify-between gap-3 bg-white',
                          overdue && 'bg-rose-50/40'
                        )}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-medium text-slate-900">{act.title}</div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{act.assigned_to_name || act.assigned_to}</span>
                            {act.due_date && (
                              <span className={overdue ? 'text-rose-600 font-semibold' : ''}>
                                · Due {formatVisitDate(act.due_date)}
                              </span>
                            )}
                            <PriorityBadge priority={act.priority} />
                          </div>
                        </div>
                        <select
                          aria-label={`Status for ${act.title}`}
                          value={act.status}
                          onChange={(e) => handleActionStatusChange(act, e.target.value)}
                          className={cn(
                            'h-8 px-2 text-xs font-medium rounded-lg border border-slate-200',
                            ACTION_STATUS_META[act.status]?.cls || ''
                          )}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'findings' ? (
            <div className="space-y-4">
              {canDocument && (
                <form
                  onSubmit={handleAddFinding}
                  className="bg-slate-50 border border-slate-200 rounded-[12px] p-3.5 flex flex-wrap items-center gap-2"
                >
                  <select
                    aria-label="Finding type"
                    value={findingType}
                    onChange={(e) => setFindingType(e.target.value)}
                    className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="OPPORTUNITY">Opportunity</option>
                    <option value="UPSELL">Upsell</option>
                    <option value="CONCERN">Concern</option>
                    <option value="SUPPORT_ISSUE">Support Issue</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={findingTitle}
                    onChange={(e) => setFindingTitle(e.target.value)}
                    placeholder="Record an opportunity, risk, or support issue..."
                    className="flex-1 min-w-[180px] h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={addingFinding}
                    className="h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  >
                    Add
                  </Button>
                </form>
              )}

              {findings.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500">
                  No findings or opportunities captured yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {findings.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-[12px] border border-slate-200 p-3.5 bg-white flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FindingTypeBadge type={f.finding_type} />
                          <span className="text-sm font-semibold text-slate-900">{f.title}</span>
                        </div>
                        {f.description && <p className="text-xs text-slate-600">{f.description}</p>}
                      </div>
                      {canPromoteOpp &&
                        ['OPPORTUNITY', 'UPSELL'].includes(f.finding_type) &&
                        !f.opportunity_id && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handlePromoteFinding(f.id)}
                            className="h-7 text-xs rounded-lg gap-1 shrink-0"
                          >
                            Promote
                            <ArrowUpRight className="w-3 h-3" />
                          </Button>
                        )}
                      {f.opportunity_id && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Linked Opp #{f.opportunity_id}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-[12px] border border-slate-200 p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Visit Documents & Discussion Points
                </div>
                {Array.isArray(visit.expected_discussion_points) &&
                visit.expected_discussion_points.length > 0 ? (
                  <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                    {visit.expected_discussion_points.map((pt, idx) => (
                      <li key={idx}>{typeof pt === 'string' ? pt : pt.point || pt.title}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">
                    No attached discussion documents or agenda items. Use the full visit page for printable PDF exports.
                  </p>
                )}
              </div>
              {onOpenFullPage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenFullPage(visit.id)}
                  className="w-full rounded-lg gap-1.5"
                >
                  Open full visit report & printable view
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
