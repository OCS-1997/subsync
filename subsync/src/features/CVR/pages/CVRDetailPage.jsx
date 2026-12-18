import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  FileText,
  Sparkles,
  ListChecks,
  History,
  CheckCircle2,
  Plus,
  ArrowUpRight,
  User,
  MapPin,
  Mail,
  Phone,
  Users,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/breadcrumb.jsx';
import { usePermissions } from '@/context/PermissionsContext';
import { PERMISSIONS } from '@/constants/permissions';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { confirmDeleteToast } from '../utils/cvrToasts';
import { cvrService } from '../services/cvrService';
import { fetchCvrUsers } from '../cvrSlice';
import {
  VisitStatusBadge,
  MeetingModeBadge,
  OutcomeBadge,
  PriorityBadge,
  FindingTypeBadge,
  ACTION_STATUS_META,
  formatVisitDate,
  formatTime,
  getInitials,
  isActionOverdue,
} from '../components/CvrBadges';

export default function CVRDetailPage() {
  const navigate = useNavigate();
  const { username, id } = useParams();
  const dispatch = useDispatch();
  const { hasAnyPermission } = usePermissions();

  const canUpdate = hasAnyPermission([PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL]);
  const canDelete = hasAnyPermission([PERMISSIONS.CVR_DELETE, PERMISSIONS.CVR_MANAGE_ALL]);
  const canDocument = hasAnyPermission([PERMISSIONS.CVR_DOCUMENT, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL]);
  const canAssignActions = hasAnyPermission([PERMISSIONS.CVR_ASSIGN_ACTIONS, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL]);
  const canPromoteOpp = hasAnyPermission([PERMISSIONS.OPPORTUNITIES_CREATE]);

  const cvrUsers = useSelector((state) => state.cvr.users);
  const [visit, setVisit] = useState(null);
  const [customerHistory, setCustomerHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview | documentation | findings | actions | history | activity

  // Documentation form state
  const [docForm, setDocForm] = useState({
    discussion_summary: '',
    key_decisions: '',
    customer_feedback: '',
    outcome: '',
    status: 'COMPLETED',
    attendance: [],
  });
  const [savingDoc, setSavingDoc] = useState(false);

  // Finding form state
  const [findingForm, setFindingForm] = useState({
    finding_type: 'OPPORTUNITY',
    title: '',
    description: '',
    severity: 'MEDIUM',
    estimated_value: '',
    linked_ticket_ref: '',
  });
  const [addingFinding, setAddingFinding] = useState(false);

  // Action form state
  const [actionForm, setActionForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'MEDIUM',
    due_date: '',
    sync_to_task: true,
  });
  const [addingAction, setAddingAction] = useState(false);

  const basePath = `/${username}/dashboard/cvr`;

  const loadVisit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cvrService.getVisitById(id);
      const v = res.data;
      setVisit(v);
      setDocForm({
        discussion_summary: v.discussion_summary || '',
        key_decisions: v.key_decisions || '',
        customer_feedback: v.customer_feedback || '',
        outcome: v.outcome || '',
        status: v.status === 'SCHEDULED' ? 'COMPLETED' : v.status,
        attendance: (v.participants || []).map((p) => ({
          username: p.username,
          name: p.name || p.username,
          attendance_status: p.attendance_status || 'INVITED',
        })),
      });
      if (v.customer_id) {
        cvrService
          .getCustomerHistory(v.customer_id)
          .then((h) => {
            setCustomerHistory((h.data || []).filter((item) => item.id !== v.id));
          })
          .catch(() => {});
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load visit details');
      navigate(basePath);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, basePath]);

  useEffect(() => {
    dispatch(fetchCvrUsers());
    loadVisit();
  }, [dispatch, loadVisit]);

  const handleDeleteVisit = () => {
    confirmDeleteToast({
      id: `delete-visit-${id}`,
      title: 'Delete Customer Visit?',
      description: 'This will permanently delete the visit, findings, and follow-up actions.',
      onConfirm: async () => {
        try {
          await cvrService.deleteVisit(id);
          toast.success('Customer visit deleted');
          navigate(basePath);
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to delete visit');
        }
      },
    });
  };

  const handleSaveDocumentation = async (e) => {
    e.preventDefault();
    setSavingDoc(true);
    try {
      const res = await cvrService.documentVisit(id, {
        discussion_summary: docForm.discussion_summary,
        key_decisions: docForm.key_decisions,
        customer_feedback: docForm.customer_feedback,
        outcome: docForm.outcome || null,
        status: docForm.status,
        attendance: docForm.attendance.map(({ username: u, attendance_status }) => ({
          username: u,
          attendance_status,
        })),
      });
      setVisit(res.data);
      toast.success('Meeting documentation saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save documentation');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleAddFinding = async (e) => {
    e.preventDefault();
    if (!findingForm.title.trim()) {
      toast.error('Please enter a finding title');
      return;
    }
    setAddingFinding(true);
    try {
      await cvrService.addFinding(id, {
        ...findingForm,
        estimated_value: findingForm.estimated_value ? Number(findingForm.estimated_value) : null,
      });
      toast.success('Finding recorded');
      setFindingForm({
        finding_type: 'OPPORTUNITY',
        title: '',
        description: '',
        severity: 'MEDIUM',
        estimated_value: '',
        linked_ticket_ref: '',
      });
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add finding');
    } finally {
      setAddingFinding(false);
    }
  };

  const handleUpdateFindingStatus = async (findingId, status) => {
    try {
      await cvrService.updateFinding(id, findingId, { status });
      toast.success('Finding status updated');
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update finding');
    }
  };

  const handlePromoteOpportunity = async (findingId) => {
    try {
      const res = await cvrService.promoteFindingToOpportunity(id, findingId);
      toast.success(res.message || 'Promoted to Opportunities');
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to promote to opportunity');
    }
  };

  const handleDeleteFinding = (findingId) => {
    confirmDeleteToast({
      id: `delete-finding-${findingId}`,
      title: 'Delete Finding?',
      description: 'Remove this recorded opportunity or issue from the visit.',
      onConfirm: async () => {
        try {
          await cvrService.deleteFinding(id, findingId);
          toast.success('Finding removed');
          loadVisit();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to remove finding');
        }
      },
    });
  };

  const handleAddAction = async (e) => {
    e.preventDefault();
    if (!actionForm.title.trim()) {
      toast.error('Please enter an action title');
      return;
    }
    setAddingAction(true);
    try {
      await cvrService.addFollowUpAction(id, actionForm);
      toast.success('Follow-up action assigned');
      setActionForm({
        title: '',
        description: '',
        assigned_to: '',
        priority: 'MEDIUM',
        due_date: '',
        sync_to_task: true,
      });
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign follow-up action');
    } finally {
      setAddingAction(false);
    }
  };

  const handleUpdateAction = async (actionId, patch) => {
    try {
      await cvrService.updateFollowUpAction(id, actionId, patch);
      toast.success('Action updated');
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update action');
    }
  };

  const handleDeleteAction = (actionId) => {
    confirmDeleteToast({
      id: `delete-action-${actionId}`,
      title: 'Delete Follow-up Action?',
      description: 'Remove this follow-up action from the visit.',
      onConfirm: async () => {
        try {
          await cvrService.deleteFollowUpAction(id, actionId);
          toast.success('Action deleted');
          loadVisit();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to delete action');
        }
      },
    });
  };

  if (loading || !visit) {
    return (
      <div className="w-full px-6 py-12 text-center text-sm text-slate-500">
        Loading visit details...
      </div>
    );
  }

  const totalActions = visit.follow_up_actions?.length || 0;
  const completedActions = (visit.follow_up_actions || []).filter((a) => a.status === 'COMPLETED').length;
  const isUrlLocation = /^https?:\/\//i.test(visit.location_details || '');

  const tabs = [
    { id: 'overview', label: 'Overview & Prep', Icon: FileText },
    { id: 'documentation', label: 'Documentation', Icon: CheckCircle2 },
    { id: 'findings', label: 'Opportunities & Issues', count: visit.findings?.length || 0, Icon: Sparkles },
    { id: 'actions', label: 'Follow-up Actions', count: totalActions, Icon: ListChecks },
    { id: 'history', label: 'Customer History', count: customerHistory.length, Icon: History },
    { id: 'activity', label: 'Activity Log', Icon: Clock },
  ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-6">
      <PageHeader
        title={visit.title}
        description={`${visit.visit_code} · ${visit.customer_name} · ${visit.meeting_type}`}
        breadcrumbItems={[
          { label: 'Customer Visits (CVR)', href: basePath },
          { label: visit.visit_code || `Visit #${visit.id}` },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => navigate(basePath)}>
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back
            </Button>
            {canDocument && activeTab !== 'documentation' && (
              <Button
                type="button"
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                onClick={() => setActiveTab('documentation')}
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Document Meeting
              </Button>
            )}
            {canUpdate && (
              <Button type="button" variant="outline" size="sm" onClick={() => navigate(`${basePath}/${id}/edit`)}>
                <Edit3 className="w-4 h-4 mr-1.5" />
                Edit
              </Button>
            )}
            {canDelete && (
              <Button type="button" variant="destructive" size="sm" onClick={handleDeleteVisit}>
                <Trash2 className="w-4 h-4 mr-1.5" />
                Delete
              </Button>
            )}
          </div>
        }
      />

      {/* Hero Summary Strip */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-gradient-to-r from-blue-50/80 via-white to-indigo-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/30 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
            {visit.visit_code}
          </span>
          <VisitStatusBadge status={visit.status} />
          <MeetingModeBadge mode={visit.meeting_mode} />
          {visit.outcome && <OutcomeBadge outcome={visit.outcome} />}
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-700 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            {formatVisitDate(visit.visit_date)}
          </span>
          {visit.start_time && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              {formatTime(visit.start_time)}
              {visit.end_time ? ` – ${formatTime(visit.end_time)}` : ''}
            </span>
          )}
          {visit.location_details && (
            isUrlLocation ? (
              <a
                href={visit.location_details}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                <MapPin className="w-4 h-4" />
                Join / Open Link
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                {visit.location_details}
              </span>
            )
          )}
        </div>
      </motion.div>

      {/* Main 12-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT 8 COLS: Tabbed Workspace */}
        <div className="xl:col-span-8 space-y-5">
          {/* Segmented Pill Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
            {tabs.map(({ id: tabId, label, count, Icon }) => {
              const isActive = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl whitespace-nowrap transition-all',
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                  {count !== undefined && count > 0 && (
                    <span
                      className={cn(
                        'px-1.5 py-0.5 text-[11px] font-semibold rounded-full tabular-nums',
                        isActive
                          ? 'bg-blue-500/50 text-white'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
                  Purpose & Meeting Preparation
                </h2>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Purpose</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {visit.purpose || 'No purpose specified.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Agenda</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {visit.agenda || 'No agenda specified.'}
                  </p>
                </div>
                {Array.isArray(visit.expected_discussion_points) && visit.expected_discussion_points.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Expected Discussion Points
                    </h3>
                    <ul className="space-y-2">
                      {visit.expected_discussion_points.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                          <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Meeting Documentation Summary
                  </h2>
                  {canDocument && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setActiveTab('documentation')}>
                      {visit.discussion_summary ? 'Edit Notes' : 'Add Documentation'}
                    </Button>
                  )}
                </div>
                {visit.discussion_summary ? (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {visit.discussion_summary}
                    </p>
                    {visit.key_decisions && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                          Key Decisions
                        </h3>
                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {visit.key_decisions}
                        </p>
                      </div>
                    )}
                    {visit.customer_feedback && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                          Customer Feedback
                        </h3>
                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {visit.customer_feedback}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    This visit has not been documented yet. Click &ldquo;Add Documentation&rdquo; after the meeting to record summary, decisions, and feedback.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'documentation' && (
            <form
              onSubmit={handleSaveDocumentation}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Meeting Documentation & Outcomes
                </h2>
                {visit.documented_at && (
                  <span className="text-xs text-slate-500">
                    Last documented by {visit.documented_by_name || visit.documented_by} on{' '}
                    {formatVisitDate(visit.documented_at)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="doc-outcome" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Overall Meeting Outcome
                  </label>
                  <select
                    id="doc-outcome"
                    disabled={!canDocument}
                    value={docForm.outcome}
                    onChange={(e) => setDocForm((p) => ({ ...p, outcome: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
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
                  <label htmlFor="doc-status" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Visit Status
                  </label>
                  <select
                    id="doc-status"
                    disabled={!canDocument}
                    value={docForm.status}
                    onChange={(e) => setDocForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="RESCHEDULED">Rescheduled</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="doc-summary" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Discussion Summary
                </label>
                <textarea
                  id="doc-summary"
                  rows={4}
                  disabled={!canDocument}
                  value={docForm.discussion_summary}
                  onChange={(e) => setDocForm((p) => ({ ...p, discussion_summary: e.target.value }))}
                  placeholder="Summarize key points discussed during the customer interaction..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="doc-decisions" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Key Decisions & Agreements
                  </label>
                  <textarea
                    id="doc-decisions"
                    rows={3}
                    disabled={!canDocument}
                    value={docForm.key_decisions}
                    onChange={(e) => setDocForm((p) => ({ ...p, key_decisions: e.target.value }))}
                    placeholder="Record decisions made and commitments agreed upon..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="doc-feedback" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Customer Feedback
                  </label>
                  <textarea
                    id="doc-feedback"
                    rows={3}
                    disabled={!canDocument}
                    value={docForm.customer_feedback}
                    onChange={(e) => setDocForm((p) => ({ ...p, customer_feedback: e.target.value }))}
                    placeholder="Capture customer sentiment, satisfaction, or specific feedback..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Participant Attendance */}
              {docForm.attendance.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Participant Attendance
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {docForm.attendance.map((att, idx) => (
                      <div
                        key={att.username}
                        className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60"
                      >
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                          {att.name}
                        </span>
                        <select
                          aria-label={`Attendance for ${att.name}`}
                          disabled={!canDocument}
                          value={att.attendance_status}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDocForm((p) => {
                              const next = [...p.attendance];
                              next[idx] = { ...next[idx], attendance_status: val };
                              return { ...p, attendance: next };
                            });
                          }}
                          className="text-xs px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="INVITED">Invited</option>
                          <option value="ATTENDED">Attended</option>
                          <option value="ABSENT">Absent</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {canDocument && (
                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm px-5"
                    disabled={savingDoc}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    {savingDoc ? 'Saving...' : 'Save Documentation'}
                  </Button>
                </div>
              )}
            </form>
          )}

          {activeTab === 'findings' && (
            <div className="space-y-5">
              {canDocument && (
                <form
                  onSubmit={handleAddFinding}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
                >
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Record Opportunity, Upsell, Concern, or Support Issue
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                    <div>
                      <label htmlFor="find-type" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Type
                      </label>
                      <select
                        id="find-type"
                        value={findingForm.finding_type}
                        onChange={(e) => setFindingForm((p) => ({ ...p, finding_type: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="OPPORTUNITY">Business Opportunity</option>
                        <option value="UPSELL">Upselling Requirement</option>
                        <option value="CONCERN">Customer Concern</option>
                        <option value="SUPPORT_ISSUE">Support Issue</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="find-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="find-title"
                        type="text"
                        required
                        value={findingForm.title}
                        onChange={(e) => setFindingForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="e.g., Additional 25 Microsoft 365 licenses"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label htmlFor="find-severity" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Priority / Severity
                      </label>
                      <select
                        id="find-severity"
                        value={findingForm.severity}
                        onChange={(e) => setFindingForm((p) => ({ ...p, severity: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2">
                      <label htmlFor="find-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Details
                      </label>
                      <input
                        id="find-desc"
                        type="text"
                        value={findingForm.description}
                        onChange={(e) => setFindingForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Context or requirements..."
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    {['OPPORTUNITY', 'UPSELL'].includes(findingForm.finding_type) ? (
                      <div>
                        <label htmlFor="find-val" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Est. Value (INR)
                        </label>
                        <input
                          id="find-val"
                          type="number"
                          min="0"
                          value={findingForm.estimated_value}
                          onChange={(e) => setFindingForm((p) => ({ ...p, estimated_value: e.target.value }))}
                          placeholder="0.00"
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    ) : (
                      <div>
                        <label htmlFor="find-ticket" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Helpdesk Ticket Ref (Optional)
                        </label>
                        <input
                          id="find-ticket"
                          type="text"
                          value={findingForm.linked_ticket_ref}
                          onChange={(e) => setFindingForm((p) => ({ ...p, linked_ticket_ref: e.target.value }))}
                          placeholder="e.g., TKT-1042"
                          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      disabled={addingFinding}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      {addingFinding ? 'Adding...' : 'Add Finding'}
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {(visit.findings || []).length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                    No opportunities or issues recorded for this visit yet.
                  </div>
                ) : (
                  visit.findings.map((f) => (
                    <div
                      key={f.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-sm flex flex-wrap items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-[240px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <FindingTypeBadge type={f.finding_type} />
                          <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                            {f.severity}
                          </span>
                          {f.estimated_value && (
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              Est. ₹{Number(f.estimated_value).toLocaleString('en-IN')}
                            </span>
                          )}
                          {f.linked_ticket_ref && (
                            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                              Ticket: {f.linked_ticket_ref}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{f.title}</h3>
                        {f.description && <p className="text-sm text-slate-600 dark:text-slate-400">{f.description}</p>}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {canDocument && (
                          <select
                            aria-label={`Status for ${f.title}`}
                            value={f.status}
                            onChange={(e) => handleUpdateFindingStatus(f.id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                          >
                            <option value="OPEN">Open</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="CONVERTED">Converted</option>
                            <option value="RESOLVED">Resolved</option>
                            <option value="CLOSED">Closed</option>
                          </select>
                        )}
                        {['OPPORTUNITY', 'UPSELL'].includes(f.finding_type) && canPromoteOpp && (
                          f.linked_opportunity_id ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/${username}/dashboard/opportunities/view/${f.linked_opportunity_id}`)}
                            >
                              View Opportunity
                              <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handlePromoteOpportunity(f.id)}
                            >
                              <Sparkles className="w-3.5 h-3.5 mr-1" />
                              Promote to Opportunity
                            </Button>
                          )
                        )}
                        {canDocument && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Delete finding"
                            onClick={() => handleDeleteFinding(f.id)}
                          >
                            <Trash2 className="w-4 h-4 text-rose-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'actions' && (
            <div className="space-y-5">
              {canAssignActions && (
                <form
                  onSubmit={handleAddAction}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
                >
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Assign Follow-up Action</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                    <div className="sm:col-span-2">
                      <label htmlFor="act-title" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Action Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="act-title"
                        type="text"
                        required
                        value={actionForm.title}
                        onChange={(e) => setActionForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="e.g., Send revised renewal proposal"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label htmlFor="act-assignee" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Assign To
                      </label>
                      <select
                        id="act-assignee"
                        value={actionForm.assigned_to}
                        onChange={(e) => setActionForm((p) => ({ ...p, assigned_to: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="">Myself ({username})</option>
                        {cvrUsers.map((u) => (
                          <option key={u.username} value={u.username}>
                            {u.name || u.username}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="act-due" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Target Date
                      </label>
                      <input
                        id="act-due"
                        type="date"
                        value={actionForm.due_date}
                        onChange={(e) => setActionForm((p) => ({ ...p, due_date: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end">
                    <div className="sm:col-span-2">
                      <label htmlFor="act-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Description / Instructions
                      </label>
                      <input
                        id="act-desc"
                        type="text"
                        value={actionForm.description}
                        onChange={(e) => setActionForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Additional context..."
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label htmlFor="act-prio" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Priority
                      </label>
                      <select
                        id="act-prio"
                        value={actionForm.priority}
                        onChange={(e) => setActionForm((p) => ({ ...p, priority: e.target.value }))}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={actionForm.sync_to_task}
                          onChange={(e) => setActionForm((p) => ({ ...p, sync_to_task: e.target.checked }))}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Sync to Tasks
                      </label>
                      <Button
                        type="submit"
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                        disabled={addingAction}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        {addingAction ? 'Adding...' : 'Assign'}
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {(visit.follow_up_actions || []).length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                    No follow-up actions assigned yet.
                  </div>
                ) : (
                  visit.follow_up_actions.map((act) => {
                    const overdue = isActionOverdue(act);
                    const assigneeName = act.assigned_to_name || act.assigned_to;
                    return (
                      <div
                        key={act.id}
                        className={cn(
                          'bg-white dark:bg-slate-900 rounded-2xl border p-4 sm:p-5 shadow-sm flex flex-wrap items-start justify-between gap-4',
                          overdue
                            ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10'
                            : 'border-slate-200/90 dark:border-slate-800'
                        )}
                      >
                        <div className="space-y-1.5 flex-1 min-w-[240px]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <PriorityBadge priority={act.priority} />
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                              <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold flex items-center justify-center">
                                {getInitials(assigneeName)}
                              </span>
                              <strong>{assigneeName}</strong>
                            </span>
                            {act.due_date && (
                              <span
                                className={cn(
                                  'text-xs',
                                  overdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-slate-500'
                                )}
                              >
                                · Due {formatVisitDate(act.due_date)}
                                {overdue && ' (Overdue)'}
                              </span>
                            )}
                            {act.task_id && (
                              <button
                                type="button"
                                onClick={() => navigate(`/${username}/dashboard/tasks/${act.task_id}`)}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 font-medium"
                              >
                                Task #{act.task_id}
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <h3 className="font-semibold text-slate-900 dark:text-slate-100">{act.title}</h3>
                          {act.description && <p className="text-sm text-slate-600 dark:text-slate-400">{act.description}</p>}
                          {act.progress_notes && (
                            <p className="text-xs text-slate-500 italic">Progress: {act.progress_notes}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Update status for ${act.title}`}
                            value={act.status}
                            onChange={(e) => handleUpdateAction(act.id, { status: e.target.value })}
                            className={cn(
                              'px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700',
                              ACTION_STATUS_META[act.status]?.cls || ''
                            )}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          {canAssignActions && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Delete action"
                              onClick={() => handleDeleteAction(act.id)}
                            >
                              <Trash2 className="w-4 h-4 text-rose-500" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Previous Visits with {visit.customer_name}
              </h2>
              {customerHistory.length === 0 ? (
                <p className="text-sm text-slate-500">No other visits recorded for this customer.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {customerHistory.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => navigate(`${basePath}/${h.id}`)}
                      className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 px-3 rounded-xl transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{h.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono">{h.visit_code}</span> · {formatVisitDate(h.visit_date)} ·{' '}
                          {h.meeting_type}
                        </div>
                      </div>
                      <VisitStatusBadge status={h.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Activity Log</h2>
              {(visit.activities || []).length === 0 ? (
                <p className="text-sm text-slate-500">No activity recorded yet.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {visit.activities.map((act) => {
                    const actorName = act.actor_name || act.actor_id;
                    return (
                      <li
                        key={act.id}
                        className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-2.5 last:border-b-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                            {getInitials(actorName)}
                          </span>
                          <div>
                            <span className="font-medium text-slate-800 dark:text-slate-200">{actorName}</span>{' '}
                            <span className="text-slate-600 dark:text-slate-400">
                              {act.action.replace(/_/g, ' ').toLowerCase()}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs text-slate-400 whitespace-nowrap">
                          {new Date(act.created_at).toLocaleString()}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* RIGHT 4 COLS: Sticky Context Sidebar */}
        <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-5">
          {/* Customer & Contact Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold text-sm flex items-center justify-center shrink-0">
                {getInitials(visit.customer_name)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Customer</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {visit.customer_name}
                </div>
              </div>
            </div>

            {Array.isArray(visit.customer_contacts) && visit.customer_contacts.length > 0 ? (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Contact Persons ({visit.customer_contacts.length})
                </div>
                <div className="space-y-3">
                  {visit.customer_contacts.map((c, idx) => (
                    <div
                      key={`${c.id || c.name}-${idx}`}
                      className="space-y-1 pb-2.5 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <User className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{c.name}</span>
                        {c.tag && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {c.tag}
                          </span>
                        )}
                      </div>
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline pl-6"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{c.email}</span>
                        </a>
                      )}
                      {c.phone && (
                        <a
                          href={`tel:${c.phone}`}
                          className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:underline pl-6"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span>{c.phone}</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (visit.contact_name || visit.contact_email || visit.contact_phone) && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Contact Person</div>
                {visit.contact_name && (
                  <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{visit.contact_name}</span>
                  </div>
                )}
                {visit.contact_email && (
                  <a
                    href={`mailto:${visit.contact_email}`}
                    className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{visit.contact_email}</span>
                  </a>
                )}
                {visit.contact_phone && (
                  <a
                    href={`tel:${visit.contact_phone}`}
                    className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{visit.contact_phone}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Visit Progress Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Interaction Progress</h2>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-100 dark:border-slate-800">
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {completedActions}/{totalActions}
                </div>
                <div className="text-[11px] text-slate-500">Actions Done</div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 p-3 border border-slate-100 dark:border-slate-800">
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {visit.findings?.length || 0}
                </div>
                <div className="text-[11px] text-slate-500">Findings Logged</div>
              </div>
            </div>
          </div>

          {/* Internal Participants Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Internal Participants ({visit.participants?.length || 0})
              </h2>
            </div>
            <ul className="space-y-2.5">
              {(visit.participants || []).map((p) => {
                const pName = p.name || p.username;
                return (
                  <li key={p.username} className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                        {getInitials(pName)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 dark:text-slate-200 truncate text-xs">
                          {pName}
                        </div>
                        <div className="text-[11px] text-slate-400">{p.role}</div>
                      </div>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                      {p.attendance_status}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
