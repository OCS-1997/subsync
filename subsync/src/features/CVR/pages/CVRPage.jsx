import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Calendar as CalendarIcon,
  Plus,
  ListChecks,
  RefreshCw,
  LayoutGrid,
  List,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/breadcrumb.jsx';
import { usePermissions } from '@/context/PermissionsContext';
import { PERMISSIONS } from '@/constants/permissions';
import { cn } from '@/lib/utils';
import { toast, dynaura } from '@/utils/toast';
import {
  fetchCvrVisits,
  fetchCvrStats,
  fetchCvrActions,
  fetchCvrUsers,
} from '../cvrSlice';
import { cvrService } from '../services/cvrService';
import CvrCalendarView from '../components/CvrCalendarView';
import CvrKpiStrip from '../components/CvrKpiStrip';
import CvrFilterBar from '../components/CvrFilterBar';
import CvrVisitList from '../components/CvrVisitList';
import CvrDetailDrawer from '../components/CvrDetailDrawer';
import CvrScheduleDrawer from '../components/CvrScheduleDrawer';
import {
  CvrListSkeleton,
  CvrEmptyState,
  CvrErrorState,
} from '../components/CvrStates';
import {
  PriorityBadge,
  ACTION_STATUS_META,
  formatVisitDate,
  getInitials,
  isActionOverdue,
  getTodayYmd,
} from '../components/CvrBadges';

const VIEW_STORAGE_KEY = 'cvr_preferred_view_v1';

function getInitialViewMode() {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    if (saved === 'table' || saved === 'grid' || saved === 'calendar') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'table';
}

export default function CVRPage() {
  const navigate = useNavigate();
  const { username } = useParams();
  const dispatch = useDispatch();
  const { hasAnyPermission } = usePermissions();

  const canCreate = hasAnyPermission([PERMISSIONS.CVR_CREATE]);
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

  const {
    visits,
    pagination,
    stats,
    users,
    actions,
    loading,
    actionsLoading,
    error,
  } = useSelector((state) => state.cvr);

  const initialView = getInitialViewMode();
  const [activeTab, setActiveTab] = useState(
    initialView === 'calendar' ? 'calendar' : 'all'
  );
  const [layoutMode, setLayoutMode] = useState(
    initialView === 'calendar' ? 'table' : initialView
  );
  const [activeKpi, setActiveKpi] = useState('total');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [hostFilter, setHostFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [customers, setCustomers] = useState([]);

  // Drawers
  const [detailState, setDetailState] = useState({
    open: false,
    visitId: null,
    tab: 'overview',
  });
  const [scheduleState, setScheduleState] = useState({
    open: false,
    mode: 'create',
    visit: null,
  });

  // Optimistic undo-delete tracking
  const [pendingDeleteIds, setPendingDeleteIds] = useState([]);
  const deleteTimersRef = useRef({});

  const basePath = `/${username}/dashboard/cvr`;
  const todayYmd = getTodayYmd();
  const isTodayActive = startDate === todayYmd && endDate === todayYmd;

  // Persist view choice in localStorage
  const handleLayoutSwitch = (nextView) => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, nextView);
    } catch {
      // ignore
    }
    if (nextView === 'calendar') {
      setActiveTab('calendar');
    } else {
      setLayoutMode(nextView);
      if (activeTab === 'calendar') {
        setActiveTab('all');
      }
    }
  };

  useEffect(() => {
    dispatch(fetchCvrUsers());
    api
      .get('/all-customer-details')
      .then((res) => setCustomers(res.data?.customers || []))
      .catch(() => {});
  }, [dispatch]);

  const loadData = useCallback(() => {
    dispatch(fetchCvrStats());
    if (activeTab === 'actions') {
      dispatch(fetchCvrActions({}));
    } else if (activeTab !== 'calendar') {
      dispatch(
        fetchCvrVisits({
          tab: activeTab,
          search: search || undefined,
          status: statusFilter || undefined,
          meetingMode: modeFilter || undefined,
          participant: hostFilter || undefined,
          customerId: customerFilter || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          limit: 20,
        })
      );
    }
  }, [
    dispatch,
    activeTab,
    search,
    statusFilter,
    modeFilter,
    hostFilter,
    customerFilter,
    startDate,
    endDate,
    page,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Cleanup delete timers on unmount
  useEffect(() => {
    const timers = deleteTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setModeFilter('');
    setHostFilter('');
    setCustomerFilter('');
    setStartDate('');
    setEndDate('');
    setActiveKpi('total');
    setPage(1);
  };

  const handleToggleToday = () => {
    setPage(1);
    if (isTodayActive) {
      setStartDate('');
      setEndDate('');
    } else {
      setStartDate(todayYmd);
      setEndDate(todayYmd);
      if (activeTab === 'calendar' || activeTab === 'actions') {
        setActiveTab('all');
      }
    }
  };

  const handleSelectKpi = (kpiId) => {
    setActiveKpi(kpiId);
    setPage(1);
    if (kpiId === 'total') {
      setActiveTab('all');
      setStatusFilter('');
    } else if (kpiId === 'upcoming') {
      setActiveTab('upcoming');
      setStatusFilter('');
    } else if (kpiId === 'completed') {
      setActiveTab('all');
      setStatusFilter('COMPLETED');
    } else if (kpiId === 'pending_actions' || kpiId === 'overdue') {
      setActiveTab('actions');
    } else if (kpiId === 'findings') {
      setActiveTab('all');
      setStatusFilter('');
    }
  };

  const handleStartVisit = async (visit) => {
    if (canUpdate && visit.status === 'SCHEDULED') {
      try {
        await cvrService.updateVisit(visit.id, { status: 'IN_PROGRESS' });
        loadData();
      } catch {
        // still open notes drawer
      }
    }
    setDetailState({ open: true, visitId: visit.id, tab: 'notes' });
  };

  const handleCancelVisit = async (visit) => {
    try {
      await cvrService.updateVisit(visit.id, { status: 'CANCELLED' });
      toast.success('Visit cancelled');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel visit');
    }
  };

  const handleDeleteVisitWithUndo = (visit) => {
    setPendingDeleteIds((prev) => [...prev, visit.id]);
    const timer = setTimeout(async () => {
      delete deleteTimersRef.current[visit.id];
      try {
        await cvrService.deleteVisit(visit.id);
        setPendingDeleteIds((prev) => prev.filter((id) => id !== visit.id));
        loadData();
      } catch (err) {
        setPendingDeleteIds((prev) => prev.filter((id) => id !== visit.id));
        toast.error(err.response?.data?.message || 'Failed to delete visit');
      }
    }, 5000);

    deleteTimersRef.current[visit.id] = timer;

    dynaura.info({
      id: `undo-delete-${visit.id}`,
      title: 'Visit deleted',
      description: `${visit.purpose || visit.title} was removed.`,
      duration: 5000,
      button: {
        title: 'Undo',
        onClick: () => {
          clearTimeout(deleteTimersRef.current[visit.id]);
          delete deleteTimersRef.current[visit.id];
          setPendingDeleteIds((prev) => prev.filter((id) => id !== visit.id));
          toast.success('Visit restored');
        },
      },
    });
  };

  const handleBulkComplete = async (ids) => {
    try {
      await Promise.all(
        ids.map((id) => cvrService.updateVisit(id, { status: 'COMPLETED' }))
      );
      toast.success(`${ids.length} visit(s) marked completed`);
      loadData();
    } catch {
      toast.error('Some visits could not be updated');
    }
  };

  const handleBulkCancel = async (ids) => {
    try {
      await Promise.all(
        ids.map((id) => cvrService.updateVisit(id, { status: 'CANCELLED' }))
      );
      toast.success(`${ids.length} visit(s) cancelled`);
      loadData();
    } catch {
      toast.error('Some visits could not be cancelled');
    }
  };

  const handleActionStatusChange = async (action, newStatus) => {
    try {
      await cvrService.updateFollowUpAction(action.visit_id, action.id, {
        status: newStatus,
      });
      toast.success(`Action marked as ${newStatus.replace('_', ' ')}`);
      dispatch(fetchCvrActions({}));
      dispatch(fetchCvrStats());
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update action');
    }
  };

  const visibleVisits = useMemo(
    () => visits.filter((v) => !pendingDeleteIds.includes(v.id)),
    [visits, pendingDeleteIds]
  );

  const hasFilters = Boolean(
    search ||
      statusFilter ||
      modeFilter ||
      hostFilter ||
      customerFilter ||
      startDate ||
      endDate
  );

  const tabs = [
    {
      id: 'all',
      label: 'All Visits',
      count: stats?.total_visits ?? 0,
    },
    {
      id: 'my_visits',
      label: 'My Visits',
      count: stats?.my_visits ?? (activeTab === 'my_visits' ? pagination?.total : stats?.total_visits ?? 0),
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      count: stats?.upcoming_visits ?? 0,
    },
    {
      id: 'pending_documentation',
      label: 'Pending Docs',
      count:
        stats?.pending_documentation ??
        Math.max(
          0,
          (stats?.total_visits ?? 0) - (stats?.completed_visits ?? 0) - (stats?.upcoming_visits ?? 0)
        ),
    },
    {
      id: 'actions',
      label: 'Follow-up Actions',
      count: stats?.my_pending_actions ?? 0,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      count: stats?.today_visits ?? 0,
    },
  ];

  const isListTab = activeTab !== 'calendar' && activeTab !== 'actions';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-4 font-sans">
      <PageHeader
        className="mb-0"
        title="Customer Visit Reports (CVR)"
        description="Track today's meetings, overdue reports, and follow-up actions."
        breadcrumbItems={[{ label: 'Customer Visits (CVR)' }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Refresh visits"
              title="Refresh"
              onClick={loadData}
              className="h-9 w-9 rounded-lg text-slate-500 hover:text-slate-900"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            {canCreate && (
              <Button
                type="button"
                onClick={() =>
                  setScheduleState({ open: true, mode: 'create', visit: null })
                }
                className="hidden md:inline-flex h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Schedule Visit
              </Button>
            )}
          </div>
        }
      />

      {/* Compact 6-Tile KPI Strip (~56px) */}
      <CvrKpiStrip
        stats={stats}
        activeKpi={activeKpi}
        onSelectKpi={handleSelectKpi}
        loading={loading}
      />

      {/* Tabs + Today Quick Filter + View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div
          role="tablist"
          aria-label="CVR views"
          className="flex items-center gap-4 overflow-x-auto -mb-px"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 py-2.5 text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 text-[11px] font-medium rounded-full tabular-nums',
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-500'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-1.5">
          {/* Today Quick Filter */}
          <button
            type="button"
            aria-pressed={isTodayActive}
            onClick={handleToggleToday}
            className={cn(
              'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
              isTodayActive
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200/90 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            )}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Today
            {Number(stats?.today_visits) > 0 && (
              <span className="text-[11px] font-semibold text-amber-700 tabular-nums">
                {stats.today_visits}
              </span>
            )}
          </button>

          {/* Persisted View Switcher (Desktop) */}
          <div
            role="group"
            aria-label="Layout view switcher"
            className="hidden md:inline-flex items-center rounded-lg border border-slate-200/90 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => handleLayoutSwitch('table')}
              aria-label="Table view"
              aria-pressed={activeTab !== 'calendar' && layoutMode === 'table'}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                activeTab !== 'calendar' && layoutMode === 'table'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              )}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => handleLayoutSwitch('grid')}
              aria-label="Cards view"
              aria-pressed={activeTab !== 'calendar' && layoutMode === 'grid'}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                activeTab !== 'calendar' && layoutMode === 'grid'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => handleLayoutSwitch('calendar')}
              aria-label="Calendar view"
              aria-pressed={activeTab === 'calendar'}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                activeTab === 'calendar'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-900'
              )}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Compact Filter Bar */}
      {isListTab && (
        <CvrFilterBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          statusFilter={statusFilter}
          onStatusChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          modeFilter={modeFilter}
          onModeChange={(val) => {
            setModeFilter(val);
            setPage(1);
          }}
          hostFilter={hostFilter}
          onHostChange={(val) => {
            setHostFilter(val);
            setPage(1);
          }}
          customerFilter={customerFilter}
          onCustomerChange={(val) => {
            setCustomerFilter(val);
            setPage(1);
          }}
          startDate={startDate}
          onStartDateChange={(val) => {
            setStartDate(val);
            setPage(1);
          }}
          endDate={endDate}
          onEndDateChange={(val) => {
            setEndDate(val);
            setPage(1);
          }}
          users={users}
          customers={customers}
          onClearAll={handleClearFilters}
        />
      )}

      {/* Main Content */}
      {activeTab === 'calendar' ? (
        <CvrCalendarView
          canCreate={canCreate}
          onSelectVisit={(id) =>
            setDetailState({ open: true, visitId: id, tab: 'overview' })
          }
          onScheduleDate={(dateStr) =>
            setScheduleState({
              open: true,
              mode: 'create',
              visit: { visit_date: dateStr },
            })
          }
        />
      ) : activeTab === 'actions' ? (
        <div className="bg-white rounded-[12px] border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-slate-900">
              Follow-up Actions ({actions.length})
            </h2>
          </div>
          {actionsLoading ? (
            <CvrListSkeleton layoutMode="table" />
          ) : actions.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ListChecks className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-medium text-slate-700">
                No follow-up actions found
              </div>
              <p className="text-xs text-slate-500">
                Follow-up actions assigned from customer visits will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Customer & Visit</th>
                    <th className="px-4 py-3 font-semibold">Assignee</th>
                    <th className="px-4 py-3 font-semibold">Priority</th>
                    <th className="px-4 py-3 font-semibold">Due Date</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {actions.map((act) => {
                    const overdue = isActionOverdue(act);
                    const assigneeName = act.assigned_to_name || act.assigned_to;
                    return (
                      <tr
                        key={act.id}
                        className={cn(
                          'hover:bg-slate-50/80 transition-colors',
                          overdue && 'bg-rose-50/40'
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {act.title}
                          </div>
                          {act.task_id && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/${username}/dashboard/tasks/${act.task_id}`
                                )
                              }
                              className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 hover:underline"
                            >
                              Task #{act.task_id}
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setDetailState({
                                open: true,
                                visitId: act.visit_id,
                                tab: 'actions',
                              })
                            }
                            className="text-left text-blue-600 hover:underline font-medium"
                          >
                            {act.customer_name}
                          </button>
                          <div className="text-xs text-slate-500">
                            {act.visit_code} · {act.visit_title}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-700 flex items-center justify-center">
                              {getInitials(assigneeName)}
                            </span>
                            <span className="text-slate-700 text-xs font-medium">
                              {assigneeName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={act.priority} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={
                              overdue
                                ? 'text-rose-600 font-semibold text-xs'
                                : 'text-slate-600 text-xs'
                            }
                          >
                            {formatVisitDate(act.due_date)}
                            {overdue && ' · Overdue'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Status for ${act.title}`}
                            value={act.status}
                            onChange={(e) =>
                              handleActionStatusChange(act, e.target.value)
                            }
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200',
                              ACTION_STATUS_META[act.status]?.cls || ''
                            )}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : error ? (
        <CvrErrorState message={error} onRetry={loadData} />
      ) : loading ? (
        <CvrListSkeleton layoutMode={layoutMode} />
      ) : visibleVisits.length === 0 ? (
        <CvrEmptyState
          hasFilters={hasFilters}
          onClearFilters={handleClearFilters}
          canCreate={canCreate}
          onSchedule={() =>
            setScheduleState({ open: true, mode: 'create', visit: null })
          }
        />
      ) : (
        <CvrVisitList
          visits={visibleVisits}
          layoutMode={layoutMode}
          page={page}
          pagination={pagination}
          onPageChange={setPage}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onOpenDetail={(visit, tab = 'overview') =>
            setDetailState({ open: true, visitId: visit.id, tab })
          }
          onStartVisit={handleStartVisit}
          onEditVisit={(visit) =>
            setScheduleState({ open: true, mode: 'edit', visit })
          }
          onDuplicateVisit={(visit) =>
            setScheduleState({ open: true, mode: 'duplicate', visit })
          }
          onCancelVisit={handleCancelVisit}
          onDeleteVisit={handleDeleteVisitWithUndo}
          onBulkComplete={handleBulkComplete}
          onBulkCancel={handleBulkCancel}
        />
      )}

      {/* Mobile Floating Action Button */}
      {canCreate && (
        <Button
          type="button"
          aria-label="Schedule Visit"
          onClick={() =>
            setScheduleState({ open: true, mode: 'create', visit: null })
          }
          className="md:hidden fixed bottom-5 right-5 z-40 h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg p-0"
        >
          <Plus className="w-6 h-6" />
        </Button>
      )}

      {/* Right-Side Detail Drawer */}
      <CvrDetailDrawer
        visitId={detailState.visitId}
        initialTab={detailState.tab}
        open={detailState.open}
        onOpenChange={(open) =>
          setDetailState((prev) => ({ ...prev, open }))
        }
        users={users}
        canUpdate={canUpdate}
        canDocument={canDocument}
        canAssignActions={canAssignActions}
        canPromoteOpp={canPromoteOpp}
        onOpenFullPage={(id) => navigate(`${basePath}/${id}`)}
        onEditVisit={(visit) => {
          setDetailState((prev) => ({ ...prev, open: false }));
          setScheduleState({ open: true, mode: 'edit', visit });
        }}
        onVisitUpdated={loadData}
      />

      {/* Schedule / Edit / Duplicate Slide-Over */}
      <CvrScheduleDrawer
        open={scheduleState.open}
        onOpenChange={(open) =>
          setScheduleState((prev) => ({ ...prev, open }))
        }
        initialVisit={scheduleState.visit}
        mode={scheduleState.mode}
        users={users}
        customers={customers}
        existingVisits={visibleVisits}
        onOpenFullPage={() => {
          if (scheduleState.mode === 'edit' && scheduleState.visit?.id) {
            navigate(`${basePath}/${scheduleState.visit.id}/edit`);
          } else if (scheduleState.visit?.visit_date) {
            navigate(`${basePath}/new?date=${scheduleState.visit.visit_date}`);
          } else {
            navigate(`${basePath}/new`);
          }
        }}
        onSaved={loadData}
      />
    </div>
  );
}
