import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  FileText,
  Sparkles,
  ListChecks,
  Eye,
  Edit3,
  Trash2,
  RefreshCw,
  LayoutGrid,
  List,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/breadcrumb.jsx';
import Pagination from '@/components/layouts/Pagination.jsx';
import { usePermissions } from '@/context/PermissionsContext';
import { PERMISSIONS } from '@/constants/permissions';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { confirmDeleteToast } from '../utils/cvrToasts';
import { fetchCvrVisits, fetchCvrStats, fetchCvrActions } from '../cvrSlice';
import { cvrService } from '../services/cvrService';
import CvrCalendarView from '../components/CvrCalendarView';
import {
  VisitStatusBadge,
  MeetingModeBadge,
  PriorityBadge,
  ACTION_STATUS_META,
  formatVisitDate,
  formatTime,
  getInitials,
  isActionOverdue,
} from '../components/CvrBadges';

export default function CVRPage() {
  const navigate = useNavigate();
  const { username } = useParams();
  const dispatch = useDispatch();
  const { hasAnyPermission } = usePermissions();

  const canCreate = hasAnyPermission([PERMISSIONS.CVR_CREATE]);
  const canUpdate = hasAnyPermission([PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL]);
  const canDelete = hasAnyPermission([PERMISSIONS.CVR_DELETE, PERMISSIONS.CVR_MANAGE_ALL]);

  const { visits, pagination, stats, actions, loading, actionsLoading } = useSelector((state) => state.cvr);

  const [activeTab, setActiveTab] = useState('all'); // all | my_visits | upcoming | pending_documentation | actions | calendar
  const [layoutMode, setLayoutMode] = useState('table'); // table | grid
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [page, setPage] = useState(1);

  const basePath = `/${username}/dashboard/cvr`;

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
          page,
          limit: 15,
        })
      );
    }
  }, [dispatch, activeTab, search, statusFilter, modeFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const handleActionStatusChange = async (action, newStatus) => {
    try {
      await cvrService.updateFollowUpAction(action.visit_id, action.id, { status: newStatus });
      toast.success(`Action marked as ${newStatus.replace('_', ' ')}`);
      dispatch(fetchCvrActions({}));
      dispatch(fetchCvrStats());
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update action');
    }
  };

  const handleDeleteVisit = (visit) => {
    confirmDeleteToast({
      id: `delete-visit-${visit.id}`,
      title: 'Delete Customer Visit?',
      description: `Permanently delete ${visit.visit_code || visit.title} and all its findings and actions.`,
      onConfirm: async () => {
        try {
          await cvrService.deleteVisit(visit.id);
          toast.success('Customer visit deleted');
          loadData();
        } catch (err) {
          toast.error(err.response?.data?.message || 'Failed to delete visit');
        }
      },
    });
  };

  const tabs = [
    { id: 'all', label: 'All Visits' },
    { id: 'my_visits', label: 'My Visits' },
    { id: 'upcoming', label: 'Upcoming', count: stats?.upcoming_visits },
    { id: 'pending_documentation', label: 'Pending Docs' },
    { id: 'actions', label: 'Follow-up Actions', count: stats?.my_pending_actions },
    { id: 'calendar', label: 'Calendar' },
  ];

  const kpiCards = [
    {
      id: 'total',
      icon: Users,
      label: 'Total Visits',
      value: stats?.total_visits ?? 0,
      tone: 'slate',
      onClick: () => {
        setActiveTab('all');
        setStatusFilter('');
        setPage(1);
      },
    },
    {
      id: 'upcoming',
      icon: CalendarIcon,
      label: 'Upcoming',
      value: stats?.upcoming_visits ?? 0,
      tone: 'blue',
      onClick: () => {
        setActiveTab('upcoming');
        setStatusFilter('');
        setPage(1);
      },
    },
    {
      id: 'completed',
      icon: CheckCircle2,
      label: 'Completed',
      value: stats?.completed_visits ?? 0,
      tone: 'emerald',
      onClick: () => {
        setActiveTab('all');
        setStatusFilter('COMPLETED');
        setPage(1);
      },
    },
    {
      id: 'pending_actions',
      icon: ListChecks,
      label: 'My Pending Actions',
      value: stats?.my_pending_actions ?? 0,
      tone: 'amber',
      onClick: () => setActiveTab('actions'),
    },
    {
      id: 'overdue',
      icon: AlertTriangle,
      label: 'Overdue Actions',
      value: stats?.overdue_actions ?? 0,
      tone: 'rose',
      onClick: () => setActiveTab('actions'),
    },
    {
      id: 'findings',
      icon: Sparkles,
      label: 'Open Findings',
      value: stats?.open_findings ?? 0,
      tone: 'teal',
      onClick: () => {
        setActiveTab('all');
        setStatusFilter('');
        setPage(1);
      },
    },
  ];

  const isListTab = activeTab !== 'calendar' && activeTab !== 'actions';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-6">
      <PageHeader
        title="Customer Visit Reports (CVR)"
        description="Schedule customer meetings, document discussions & outcomes, capture opportunities, and track follow-up actions."
        breadcrumbItems={[{ label: 'Customer Visits (CVR)' }]}
        actions={
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="w-4 h-4 mr-1.5" />
              Refresh
            </Button>
            {canCreate && (
              <Button
                type="button"
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                onClick={() => navigate(`${basePath}/new`)}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Schedule Visit
              </Button>
            )}
          </div>
        }
      />

      {/* Interactive Bento KPI Strip */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
      >
        {kpiCards.map((kpi) => (
          <KpiCard
            key={kpi.id}
            icon={kpi.icon}
            label={kpi.label}
            value={kpi.value}
            tone={kpi.tone}
            onClick={kpi.onClick}
          />
        ))}
      </motion.div>

      {/* Segmented Tabs + Layout Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl whitespace-nowrap transition-all',
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                )}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 text-[11px] font-semibold rounded-full tabular-nums',
                      isActive
                        ? 'bg-blue-500/50 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {isListTab && (
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              aria-label="Table view"
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                layoutMode === 'table'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              )}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-label="Card grid view"
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                layoutMode === 'grid'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
          </div>
        )}
      </div>

      {/* Filters for List Views */}
      {isListTab && (
        <search>
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-end gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm"
          >
            <div className="flex-1 min-w-[240px]">
              <label htmlFor="cvr-search" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Search visits
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="cvr-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, visit code, customer, contact, or purpose..."
                  className="w-full pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="w-44">
              <label htmlFor="cvr-status-filter" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                id="cvr-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="RESCHEDULED">Rescheduled</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div className="w-48">
              <label htmlFor="cvr-mode-filter" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Meeting Mode
              </label>
              <select
                id="cvr-mode-filter"
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="">All Modes</option>
                <option value="CUSTOMER_LOCATION">Customer Location</option>
                <option value="ONLINE">Online</option>
                <option value="OCS_OFFICE">At OCS Office</option>
              </select>
            </div>

            <Button type="submit" size="sm" variant="secondary" className="h-9 px-4 rounded-xl">
              Apply
            </Button>
            {(search || statusFilter || modeFilter) && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-9 rounded-xl text-slate-500"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setModeFilter('');
                  setPage(1);
                }}
              >
                <X className="w-3.5 h-3.5 mr-1" />
                Clear
              </Button>
            )}
          </form>
        </search>
      )}

      {/* Main Content */}
      {activeTab === 'calendar' ? (
        <CvrCalendarView
          canCreate={canCreate}
          onSelectVisit={(id) => navigate(`${basePath}/${id}`)}
          onScheduleDate={(dateStr) => navigate(`${basePath}/new?date=${dateStr}`)}
        />
      ) : activeTab === 'actions' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Follow-up Actions ({actions.length})
            </h2>
          </div>
          {actionsLoading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading follow-up actions...</div>
          ) : actions.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ListChecks className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">No follow-up actions found</div>
              <p className="text-xs text-slate-500">Follow-up actions assigned from customer visits will appear here.</p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Follow-up actions table" className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50/90 dark:bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Action</th>
                    <th className="px-5 py-3.5 font-semibold">Customer & Visit</th>
                    <th className="px-5 py-3.5 font-semibold">Assignee</th>
                    <th className="px-5 py-3.5 font-semibold">Priority</th>
                    <th className="px-5 py-3.5 font-semibold">Due Date</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {actions.map((act) => {
                    const overdue = isActionOverdue(act);
                    const assigneeName = act.assigned_to_name || act.assigned_to;
                    return (
                      <tr
                        key={act.id}
                        className={cn(
                          'transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
                          overdue && 'bg-rose-50/40 dark:bg-rose-950/15'
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{act.title}</div>
                          {act.description && (
                            <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{act.description}</div>
                          )}
                          {act.task_id && (
                            <button
                              type="button"
                              onClick={() => navigate(`/${username}/dashboard/tasks/${act.task_id}`)}
                              className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Task #{act.task_id}
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => navigate(`${basePath}/${act.visit_id}`)}
                            className="text-left text-blue-600 dark:text-blue-400 hover:underline font-medium"
                          >
                            {act.customer_name}
                          </button>
                          <div className="text-xs text-slate-500">
                            <span className="font-mono text-[11px]">{act.visit_code}</span> · {act.visit_title}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="inline-flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center">
                              {getInitials(assigneeName)}
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 text-xs font-medium">
                              {assigneeName}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <PriorityBadge priority={act.priority} />
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className={overdue ? 'text-rose-600 dark:text-rose-400 font-semibold text-xs' : 'text-slate-600 dark:text-slate-300 text-xs'}>
                            {formatVisitDate(act.due_date)}
                            {overdue && ' · Overdue'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            aria-label={`Status for ${act.title}`}
                            value={act.status}
                            onChange={(e) => handleActionStatusChange(act, e.target.value)}
                            className={cn(
                              'px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700',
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
      ) : loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-12 text-center text-sm text-slate-500">
          Loading customer visits...
        </div>
      ) : visits.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-14 text-center space-y-3.5 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div className="text-base font-semibold text-slate-900 dark:text-slate-100">No customer visits found</div>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Schedule your first customer visit to document agendas, meeting outcomes, opportunities, and follow-up actions.
          </p>
          {canCreate && (
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              onClick={() => navigate(`${basePath}/new`)}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Schedule Visit
            </Button>
          )}
        </div>
      ) : layoutMode === 'grid' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visits.map((visit) => (
              <div
                key={visit.id}
                onClick={() => navigate(`${basePath}/${visit.id}`)}
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {visit.visit_code}
                    </span>
                    <VisitStatusBadge status={visit.status} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                      {visit.title}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">{visit.meeting_type}</div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(visit.customer_name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {visit.customer_name}
                      </div>
                      {visit.contact_name && (
                        <div className="text-xs text-slate-500 truncate">{visit.contact_name}</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                      {formatVisitDate(visit.visit_date)}
                      {visit.start_time ? ` · ${formatTime(visit.start_time)}` : ''}
                    </span>
                    <MeetingModeBadge mode={visit.meeting_mode} />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                        {visit.pending_actions || 0}/{visit.total_actions || 0} actions
                      </span>
                      {Number(visit.overdue_actions) > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 font-medium tabular-nums">
                          {visit.overdue_actions} overdue
                        </span>
                      )}
                      {Number(visit.findings_count) > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 tabular-nums">
                          {visit.findings_count} findings
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {canUpdate && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`${basePath}/${visit.id}/edit`);
                          }}
                          title="Edit Visit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-rose-500 hover:text-rose-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteVisit(visit);
                          }}
                          title="Delete Visit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {pagination?.totalPages > 1 && (
            <Pagination currentPage={page} totalPages={pagination.totalPages} onPageChange={setPage} />
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Customer visits list" className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50/90 dark:bg-slate-950/70 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Visit</th>
                  <th className="px-5 py-3.5 font-semibold">Customer & Contact</th>
                  <th className="px-5 py-3.5 font-semibold">Date & Time</th>
                  <th className="px-5 py-3.5 font-semibold">Mode</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Actions / Findings</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visits.map((visit) => (
                  <tr
                    key={visit.id}
                    className="group hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    onClick={() => navigate(`${basePath}/${visit.id}`)}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {visit.visit_code}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {visit.title}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {visit.meeting_type} · Host: {visit.created_by_name || visit.created_by}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(visit.customer_name)}
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {visit.customer_name}
                          </div>
                          {visit.contact_name && (
                            <div className="text-xs text-slate-500 truncate">{visit.contact_name}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {formatVisitDate(visit.visit_date)}
                      </div>
                      {visit.start_time && (
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {formatTime(visit.start_time)}
                          {visit.end_time ? ` - ${formatTime(visit.end_time)}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <MeetingModeBadge mode={visit.meeting_mode} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <VisitStatusBadge status={visit.status} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs tabular-nums">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {visit.pending_actions || 0}/{visit.total_actions || 0} actions
                        </span>
                        {Number(visit.overdue_actions) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 font-medium">
                            {visit.overdue_actions} overdue
                          </span>
                        )}
                        {Number(visit.findings_count) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                            {visit.findings_count} findings
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className="px-5 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`${basePath}/${visit.id}`)}
                          title="View Visit"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {canUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`${basePath}/${visit.id}/edit`)}
                            title="Edit Visit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteVisit(visit)}
                            title="Delete Visit"
                          >
                            <Trash2 className="w-4 h-4 text-rose-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination?.totalPages > 1 && (
            <div className="p-3.5 border-t border-slate-200 dark:border-slate-800">
              <Pagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// eslint-disable-next-line react/prop-types
function KpiCard({ icon: Icon, label, value, tone = 'slate', onClick }) {
  const toneCls = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    teal: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all flex items-center gap-3.5"
    >
      <div className={`p-2.5 rounded-xl shrink-0 ${toneCls}`}>
        <Icon className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-none tabular-nums">
          {value}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">{label}</div>
      </div>
    </button>
  );
}
