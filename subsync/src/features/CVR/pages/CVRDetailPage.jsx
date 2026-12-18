import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FileText,
  CheckCircle2,
  Sparkles,
  ListChecks,
  History,
  Plus,
  Trash2,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/context/PermissionsContext';
import { PERMISSIONS } from '@/constants/permissions';
import { cn } from '@/lib/utils';
import { toast, dynaura } from '@/utils/toast';
import { cvrService } from '../services/cvrService';
import { fetchCvrUsers } from '../cvrSlice';
import CvrDetailHeader from '../components/detail/CvrDetailHeader';
import CvrOverviewTab from '../components/detail/CvrOverviewTab';
import CvrDocumentationCard from '../components/detail/CvrDocumentationCard';
import CvrDetailSidebar from '../components/detail/CvrDetailSidebar';
import CvrActivitySection from '../components/detail/CvrActivitySection';
import CvrScheduleDrawer from '../components/CvrScheduleDrawer';
import {
  PriorityBadge,
  FindingTypeBadge,
  SmartVisitStatusBadge,
  ACTION_STATUS_META,
  formatVisitDate,
  getInitials,
  isActionOverdue,
  computeSmartVisitStatus,
} from '../components/CvrBadges';

const VALID_TABS = new Set([
  'overview',
  'documentation',
  'findings',
  'actions',
  'history',
]);

export default function CVRDetailPage() {
  const navigate = useNavigate();
  const { username, id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { hasAnyPermission } = usePermissions();

  const canUpdate = hasAnyPermission([
    PERMISSIONS.CVR_UPDATE,
    PERMISSIONS.CVR_MANAGE_ALL,
  ]);
  const canDelete = hasAnyPermission([
    PERMISSIONS.CVR_DELETE,
    PERMISSIONS.CVR_MANAGE_ALL,
  ]);
  const canDocument = hasAnyPermission([
    PERMISSIONS.CVR_DOCUMENT,
    PERMISSIONS.CVR_UPDATE,
    PERMISSIONS.CVR_MANAGE_ALL,
  ]);
  const canAssignActions = hasAnyPermission([
    PERMISSIONS.CVR_ASSIGN_ACTIONS,
    PERMISSIONS.CVR_UPDATE,
    PERMISSIONS.CVR_MANAGE_ALL,
  ]);
  const canPromoteOpp = hasAnyPermission([PERMISSIONS.OPPORTUNITIES_CREATE]);

  const cvrUsers = useSelector((state) => state.cvr.users);
  const currentUser = useSelector((state) => state.auth?.user);

  const initialTabParam = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(
    VALID_TABS.has(initialTabParam) ? initialTabParam : 'overview'
  );

  const [visit, setVisit] = useState(null);
  const [customerHistory, setCustomerHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [prepProgress, setPrepProgress] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Schedule drawer for Reschedule / Duplicate
  const [scheduleDrawer, setScheduleDrawer] = useState({
    open: false,
    mode: 'edit',
  });

  // Findings form
  const [findingForm, setFindingForm] = useState({
    finding_type: 'OPPORTUNITY',
    title: '',
    description: '',
    severity: 'MEDIUM',
    estimated_value: '',
  });
  const [addingFinding, setAddingFinding] = useState(false);

  // Action form
  const actionInputRef = useRef(null);
  const [actionForm, setActionForm] = useState({
    title: '',
    assigned_to: '',
    priority: 'MEDIUM',
    due_date: '',
    sync_to_task: true,
  });
  const [addingAction, setAddingAction] = useState(false);

  const basePath = `/${username}/dashboard/cvr`;

  const setActiveTab = useCallback(
    (nextTab) => {
      if (hasUnsavedChanges && nextTab !== activeTab) {
        const proceed = window.confirm(
          'You have unsaved documentation changes. Leave this tab anyway?'
        );
        if (!proceed) return;
      }
      setActiveTabState(nextTab);
      setSearchParams({ tab: nextTab }, { replace: true });
    },
    [hasUnsavedChanges, activeTab, setSearchParams]
  );

  const loadVisit = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await cvrService.getVisitById(id);
      const v = res.data;
      setVisit(v);
      if (v.customer_id) {
        cvrService
          .getCustomerHistory(v.customer_id)
          .then((h) => {
            setCustomerHistory((h.data || []).filter((item) => item.id !== v.id));
          })
          .catch(() => {});
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load visit details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    dispatch(fetchCvrUsers());
    loadVisit();
  }, [dispatch, loadVisit]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  // Keyboard shortcuts: E = Edit, D = Document Meeting
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'e' || e.key === 'E') {
        if (canUpdate) {
          e.preventDefault();
          navigate(`${basePath}/${id}/edit`);
        }
      } else if (e.key === 'd' || e.key === 'D') {
        if (canDocument) {
          e.preventDefault();
          setActiveTab('documentation');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUpdate, canDocument, navigate, basePath, id, setActiveTab]);

  const handleStartMeeting = async () => {
    if (!visit) return;
    try {
      await cvrService.updateVisit(visit.id, { status: 'IN_PROGRESS' });
      toast.success('Meeting started');
      loadVisit();
      setActiveTab('documentation');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start meeting');
    }
  };

  const handleCancelVisit = async () => {
    if (!visit) return;
    try {
      await cvrService.updateVisit(visit.id, { status: 'CANCELLED' });
      toast.success('Visit cancelled');
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel visit');
    }
  };

  const handleDeleteVisit = () => {
    if (!visit) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      try {
        await cvrService.deleteVisit(visit.id);
        navigate(basePath);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to delete visit');
      }
    }, 4500);

    dynaura.info({
      id: `undo-delete-visit-${visit.id}`,
      title: 'Visit scheduled for deletion',
      description: `${visit.purpose || visit.title} will be removed.`,
      duration: 4500,
      button: {
        title: 'Undo',
        onClick: () => {
          cancelled = true;
          clearTimeout(timer);
          toast.success('Deletion cancelled');
        },
      },
    });
  };

  const handleAddFinding = async (e) => {
    e.preventDefault();
    if (!findingForm.title.trim()) return;
    setAddingFinding(true);
    try {
      await cvrService.addFinding(id, {
        ...findingForm,
        estimated_value: findingForm.estimated_value
          ? Number(findingForm.estimated_value)
          : null,
      });
      toast.success('Finding recorded');
      setFindingForm({
        finding_type: 'OPPORTUNITY',
        title: '',
        description: '',
        severity: 'MEDIUM',
        estimated_value: '',
      });
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add finding');
    } finally {
      setAddingFinding(false);
    }
  };

  const handlePromoteOpportunity = async (findingId) => {
    try {
      const res = await cvrService.promoteFindingToOpportunity(id, findingId);
      toast.success(res.message || 'Promoted to Opportunities');
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to promote');
    }
  };

  const handleDeleteFinding = (findingId) => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      try {
        await cvrService.deleteFinding(id, findingId);
        loadVisit();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to remove finding');
      }
    }, 4000);

    dynaura.info({
      id: `undo-finding-${findingId}`,
      title: 'Finding removed',
      duration: 4000,
      button: {
        title: 'Undo',
        onClick: () => {
          cancelled = true;
          clearTimeout(timer);
          toast.success('Finding restored');
        },
      },
    });
  };

  const handleAddAction = async (e) => {
    e.preventDefault();
    if (!actionForm.title.trim()) return;
    setAddingAction(true);
    try {
      await cvrService.addFollowUpAction(id, {
        ...actionForm,
        assigned_to: actionForm.assigned_to || visit?.created_by,
      });
      toast.success('Follow-up action assigned');
      setActionForm({
        title: '',
        assigned_to: '',
        priority: 'MEDIUM',
        due_date: '',
        sync_to_task: true,
      });
      loadVisit();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add action');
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
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      try {
        await cvrService.deleteFollowUpAction(id, actionId);
        loadVisit();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to delete action');
      }
    }, 4000);

    dynaura.info({
      id: `undo-action-${actionId}`,
      title: 'Follow-up action removed',
      duration: 4000,
      button: {
        title: 'Undo',
        onClick: () => {
          cancelled = true;
          clearTimeout(timer);
          toast.success('Action restored');
        },
      },
    });
  };

  // Loading Skeleton State
  if (loading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse" aria-busy="true">
        <div className="h-4 w-48 bg-slate-200 rounded" />
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-7 w-72 bg-slate-200 rounded" />
            <div className="h-4 w-44 bg-slate-100 rounded" />
          </div>
          <div className="h-9 w-36 bg-slate-200 rounded-lg" />
        </div>
        <div className="h-20 bg-white rounded-[12px] border border-slate-200" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-4">
            <div className="h-10 bg-slate-100 rounded-lg" />
            <div className="h-64 bg-white rounded-[12px] border border-slate-200" />
          </div>
          <div className="xl:col-span-4 space-y-4">
            <div className="h-48 bg-white rounded-[12px] border border-slate-200" />
            <div className="h-36 bg-white rounded-[12px] border border-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  // Error State with Retry
  if (loadError || !visit) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-10">
        <div
          role="alert"
          className="max-w-xl mx-auto bg-rose-50 border border-rose-200 rounded-[12px] p-6 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-rose-900">
                Could not load customer visit
              </h2>
              <p className="text-xs text-rose-700 mt-1">
                {loadError || 'Visit not found or inaccessible.'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadVisit}
            className="bg-white border-rose-300 text-rose-700 hover:bg-rose-50 shrink-0 rounded-lg"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const actionsList = visit.follow_up_actions || [];
  const findingsList = visit.findings || [];
  const totalActions = actionsList.length;
  const completedActions = actionsList.filter((a) => a.status === 'COMPLETED').length;
  const hasOverdueActions = actionsList.some((a) => isActionOverdue(a));
  const smartStatus = computeSmartVisitStatus(visit);
  const needsDocumentation =
    smartStatus.key === 'OVERDUE' ||
    (visit.status === 'IN_PROGRESS' && !visit.discussion_summary);

  const tabs = [
    { id: 'overview', label: 'Overview & Prep', Icon: FileText },
    {
      id: 'documentation',
      label: 'Documentation',
      Icon: CheckCircle2,
      badge: visit.discussion_summary ? 'Done' : null,
      needsAttention: needsDocumentation,
    },
    {
      id: 'findings',
      label: 'Opportunities',
      Icon: Sparkles,
      badge: String(findingsList.length),
    },
    {
      id: 'actions',
      label: 'Actions',
      Icon: ListChecks,
      badge: `${completedActions}/${totalActions}`,
      needsAttention: hasOverdueActions,
    },
    {
      id: 'history',
      label: 'History',
      Icon: History,
      badge: String(customerHistory.length),
    },
  ];

  const lastContactedDate =
    customerHistory.length > 0 ? customerHistory[0].visit_date : visit.visit_date;

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 pb-24 sm:pb-8 space-y-6">
      <CvrDetailHeader
        visit={visit}
        basePath={basePath}
        prepProgress={prepProgress}
        canUpdate={canUpdate}
        canDocument={canDocument}
        canDelete={canDelete}
        onStartMeeting={handleStartMeeting}
        onDocumentMeeting={() => setActiveTab('documentation')}
        onAddFollowUp={() => {
          setActiveTab('actions');
          setTimeout(() => actionInputRef.current?.focus(), 100);
        }}
        onEdit={() => navigate(`${basePath}/${id}/edit`)}
        onDuplicate={() => setScheduleDrawer({ open: true, mode: 'duplicate' })}
        onReschedule={() => setScheduleDrawer({ open: true, mode: 'edit' })}
        onCancelVisit={handleCancelVisit}
        onDeleteVisit={handleDeleteVisit}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Tabs + Content + Activity */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Scrollable Tabs with Fade Edges on Small Screens */}
          <div className="relative">
            <div
              role="tablist"
              aria-label="Visit detail sections"
              className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 no-scrollbar"
            >
              {tabs.map((tab) => {
                const Icon = tab.Icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'relative inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium rounded-lg whitespace-nowrap transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={cn(
                          'px-1.5 py-0.5 text-[11px] font-semibold rounded-full tabular-nums',
                          isActive
                            ? 'bg-blue-500/60 text-white'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {tab.badge}
                      </span>
                    )}
                    {tab.needsAttention && (
                      <span
                        className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                        title="Needs attention"
                        aria-label="Needs attention"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div
              className="pointer-events-none absolute right-0 top-0 bottom-2 w-6 bg-gradient-to-l from-slate-50 to-transparent sm:hidden"
              aria-hidden="true"
            />
          </div>

          {activeTab === 'overview' && (
            <CvrOverviewTab
              visit={visit}
              canUpdate={canUpdate}
              onVisitUpdated={loadVisit}
              onPrepProgressChange={setPrepProgress}
            />
          )}

          {activeTab === 'documentation' && (
            <CvrDocumentationCard
              visit={visit}
              canDocument={canDocument}
              onSaved={loadVisit}
              onDirtyChange={setHasUnsavedChanges}
            />
          )}

          {activeTab === 'findings' && (
            <div className="space-y-4">
              {canDocument && (
                <form
                  onSubmit={handleAddFinding}
                  className="bg-white rounded-[12px] border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center gap-2"
                >
                  <select
                    aria-label="Finding type"
                    value={findingForm.finding_type}
                    onChange={(e) =>
                      setFindingForm((p) => ({ ...p, finding_type: e.target.value }))
                    }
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
                    value={findingForm.title}
                    onChange={(e) =>
                      setFindingForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="Capture an opportunity, upsell, concern, or support issue..."
                    className="flex-1 min-w-[200px] h-9 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={addingFinding}
                    className="h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Finding
                  </Button>
                </form>
              )}

              {findingsList.length === 0 ? (
                <div className="bg-white rounded-[12px] border border-slate-200 p-10 text-center space-y-2">
                  <Sparkles className="w-9 h-9 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    No opportunities or issues logged
                  </h3>
                  <p className="text-xs text-slate-500">
                    Record upsells, new requirements, or customer concerns discovered during this visit.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {findingsList.map((f) => (
                    <div
                      key={f.id}
                      className="bg-white rounded-[12px] border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FindingTypeBadge type={f.finding_type} />
                          <span className="text-sm font-semibold text-slate-900">
                            {f.title}
                          </span>
                        </div>
                        {f.description && (
                          <p className="text-xs text-slate-600">{f.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {canPromoteOpp &&
                          ['OPPORTUNITY', 'UPSELL'].includes(f.finding_type) &&
                          !f.opportunity_id && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handlePromoteOpportunity(f.id)}
                              className="h-7 text-xs rounded-lg gap-1"
                            >
                              Promote
                              <ArrowUpRight className="w-3 h-3" />
                            </Button>
                          )}
                        {f.opportunity_id && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                            Opp #{f.opportunity_id}
                          </span>
                        )}
                        {canDocument && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete finding ${f.title}`}
                            onClick={() => handleDeleteFinding(f.id)}
                            className="h-7 w-7 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'actions' && (
            <div className="space-y-4">
              {canAssignActions && (
                <form
                  onSubmit={handleAddAction}
                  className="bg-white rounded-[12px] border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center gap-2"
                >
                  <input
                    ref={actionInputRef}
                    type="text"
                    required
                    value={actionForm.title}
                    onChange={(e) =>
                      setActionForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="Add a follow-up action..."
                    className="flex-1 min-w-[200px] h-9 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <select
                    aria-label="Action assignee"
                    value={actionForm.assigned_to}
                    onChange={(e) =>
                      setActionForm((p) => ({ ...p, assigned_to: e.target.value }))
                    }
                    className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="">Owner (Host)</option>
                    {cvrUsers.map((u) => (
                      <option key={u.username} value={u.username}>
                        {u.name || u.username}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Due date"
                    value={actionForm.due_date}
                    onChange={(e) =>
                      setActionForm((p) => ({ ...p, due_date: e.target.value }))
                    }
                    className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={addingAction}
                    className="h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Action
                  </Button>
                </form>
              )}

              {actionsList.length === 0 ? (
                <div className="bg-white rounded-[12px] border border-slate-200 p-10 text-center space-y-2">
                  <ListChecks className="w-9 h-9 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    No follow-up actions yet
                  </h3>
                  <p className="text-xs text-slate-500">
                    Assign owners and due dates for post-meeting next steps above.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-[12px] border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  {actionsList.map((act) => {
                    const overdue = isActionOverdue(act);
                    const assigneeName = act.assigned_to_name || act.assigned_to;
                    return (
                      <div
                        key={act.id}
                        className={cn(
                          'p-4 flex flex-wrap items-center justify-between gap-3',
                          overdue && 'bg-rose-50/40'
                        )}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="text-sm font-semibold text-slate-900">
                            {act.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <span className="w-4 h-4 rounded-full bg-slate-200 text-[9px] font-semibold flex items-center justify-center text-slate-700">
                                {getInitials(assigneeName)}
                              </span>
                              {assigneeName}
                            </span>
                            {act.due_date && (
                              <span className={overdue ? 'text-rose-600 font-semibold' : ''}>
                                · Due {formatVisitDate(act.due_date)}
                                {overdue && ' (Overdue)'}
                              </span>
                            )}
                            <PriorityBadge priority={act.priority} />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for ${act.title}`}
                            value={act.status}
                            onChange={(e) =>
                              handleUpdateAction(act.id, { status: e.target.value })
                            }
                            className={cn(
                              'h-8 px-2.5 text-xs font-medium rounded-lg border border-slate-200',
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
                              aria-label={`Delete action ${act.title}`}
                              onClick={() => handleDeleteAction(act.id)}
                              className="h-8 w-8 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
              <h2 className="text-[16px] font-semibold text-slate-900">
                Previous Visits with {visit.customer_name}
              </h2>
              {customerHistory.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <History className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-500">
                    No previous visits recorded for this customer.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {customerHistory.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => navigate(`${basePath}/${h.id}`)}
                      className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 px-2 rounded-lg transition-colors"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {h.purpose || h.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono">{h.visit_code}</span> ·{' '}
                          {formatVisitDate(h.visit_date)} · {h.meeting_type}
                        </div>
                      </div>
                      <SmartVisitStatusBadge visit={h} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Comments (@mentions) + Collapsible Activity & Audit Timeline */}
          <CvrActivitySection
            visitId={visit.id}
            activities={visit.activities || []}
            users={cvrUsers}
            currentUserName={currentUser?.name || username || 'You'}
          />
        </div>

        {/* Right 4 Columns: Sticky Context Sidebar */}
        <CvrDetailSidebar
          visit={visit}
          username={username}
          users={cvrUsers}
          prepProgress={prepProgress}
          lastContactedDate={lastContactedDate}
          canUpdate={canUpdate}
          onVisitUpdated={loadVisit}
        />
      </div>

      {/* Reschedule / Duplicate Slide-Over */}
      <CvrScheduleDrawer
        open={scheduleDrawer.open}
        onOpenChange={(open) => setScheduleDrawer((p) => ({ ...p, open }))}
        initialVisit={visit}
        mode={scheduleDrawer.mode}
        users={cvrUsers}
        customers={[]}
        existingVisits={[]}
        onOpenFullPage={() =>
          navigate(
            scheduleDrawer.mode === 'edit'
              ? `${basePath}/${visit.id}/edit`
              : `${basePath}/new`
          )
        }
        onSaved={loadVisit}
      />
    </div>
  );
}
