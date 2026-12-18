/* eslint-disable react/prop-types */
import { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Video,
  MapPin,
  MoreHorizontal,
  Edit3,
  Copy,
  XCircle,
  Trash2,
  ExternalLink,
  Play,
  FileEdit,
  Eye,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import Pagination from '@/components/layouts/Pagination.jsx';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import {
  SmartVisitStatusBadge,
  MeetingModeBadge,
  AvatarStack,
  computeSmartVisitStatus,
  getVisitTimeGroup,
  getRelativeVisitTime,
  getFullVisitDateTime,
} from './CvrBadges';

const GROUP_ORDER = ['Overdue', 'Today', 'Tomorrow', 'This Week', 'Later'];

const GROUP_STYLE = {
  Overdue: 'bg-slate-50/95 text-rose-700 border-slate-200/80',
  Today: 'bg-slate-50/95 text-slate-900 border-slate-200/80',
  Tomorrow: 'bg-slate-50/95 text-slate-700 border-slate-200/80',
  'This Week': 'bg-slate-50/95 text-slate-600 border-slate-200/80',
  Later: 'bg-slate-50/95 text-slate-500 border-slate-200/80',
};

function getPrimaryAction(visit) {
  const smart = computeSmartVisitStatus(visit);
  if (smart.key === 'COMPLETED' || smart.key === 'CANCELLED') {
    return { label: 'View', mode: 'overview', Icon: Eye, variant: 'outline' };
  }
  if (smart.key === 'OVERDUE' || visit.status === 'IN_PROGRESS') {
    return { label: 'Write report', mode: 'notes', Icon: FileEdit, variant: 'default' };
  }
  return { label: 'Start visit', mode: 'start', Icon: Play, variant: 'default' };
}

function getDirectionsUrl(locationDetails) {
  if (!locationDetails) return null;
  if (/^https?:\/\//i.test(locationDetails)) return locationDetails;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationDetails)}`;
}

function getJoinUrl(locationDetails) {
  if (!locationDetails) return null;
  if (/^https?:\/\//i.test(locationDetails)) return locationDetails;
  return null;
}

export default function CvrVisitList({
  visits = [],
  layoutMode = 'table',
  page = 1,
  pagination,
  onPageChange,
  canUpdate = false,
  canDelete = false,
  onOpenDetail,
  onStartVisit,
  onEditVisit,
  onDuplicateVisit,
  onCancelVisit,
  onDeleteVisit,
  onBulkComplete,
  onBulkCancel,
}) {
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'asc' });
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  // Sort visits (default ascending by visit_date + start_time)
  const sortedVisits = useMemo(() => {
    const copy = [...visits];
    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      if (sortConfig.key === 'title') {
        const at = (a.purpose || a.title || '').toLowerCase();
        const bt = (b.purpose || b.title || '').toLowerCase();
        return at.localeCompare(bt) * dir;
      }
      if (sortConfig.key === 'customer') {
        const ac = (a.customer_name || '').toLowerCase();
        const bc = (b.customer_name || '').toLowerCase();
        return ac.localeCompare(bc) * dir;
      }
      if (sortConfig.key === 'status') {
        const as = computeSmartVisitStatus(a).label;
        const bs = computeSmartVisitStatus(b).label;
        return as.localeCompare(bs) * dir;
      }
      // Default: date ascending
      const ad = `${String(a.visit_date || '').slice(0, 10)} ${a.start_time || '00:00'}`;
      const bd = `${String(b.visit_date || '').slice(0, 10)} ${b.start_time || '00:00'}`;
      return ad.localeCompare(bd) * dir;
    });
    return copy;
  }, [visits, sortConfig]);

  // Group visits by Overdue, Today, Tomorrow, This Week, Later
  const groupedVisits = useMemo(() => {
    const map = new Map(GROUP_ORDER.map((g) => [g, []]));
    for (const v of sortedVisits) {
      const grp = getVisitTimeGroup(v);
      map.get(grp).push(v);
    }
    return GROUP_ORDER.map((g) => ({ group: g, items: map.get(g) })).filter(
      (entry) => entry.items.length > 0
    );
  }, [sortedVisits]);

  const allVisibleIds = useMemo(() => sortedVisits.map((v) => v.id), [sortedVisits]);
  const allSelected =
    allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allVisibleIds);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportSelectedCsv = () => {
    const rows = sortedVisits.filter((v) => selectedIds.includes(v.id));
    if (rows.length === 0) return;
    const headers = ['Code', 'Title', 'Customer', 'Date', 'Time', 'Mode', 'Status'];
    const csvLines = [
      headers.join(','),
      ...rows.map((v) =>
        [
          v.visit_code || '',
          `"${String(v.purpose || v.title || '').replace(/"/g, '""')}"`,
          `"${String(v.customer_name || '').replace(/"/g, '""')}"`,
          String(v.visit_date || '').slice(0, 10),
          v.start_time || '',
          v.meeting_mode || '',
          computeSmartVisitStatus(v).label,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cvr-visits-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} visit(s)`);
  };

  const renderOverflowMenu = (visit) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`More actions for ${visit.purpose || visit.title}`}
          onClick={(e) => e.stopPropagation()}
          className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
        >
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44" onClick={(e) => e.stopPropagation()}>
        {canUpdate && (
          <DropdownMenuItem onClick={() => onEditVisit(visit)}>
            <Edit3 className="w-3.5 h-3.5 mr-2" />
            Edit
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onDuplicateVisit(visit)}>
          <Copy className="w-3.5 h-3.5 mr-2" />
          Duplicate
        </DropdownMenuItem>
        {canUpdate && visit.status !== 'CANCELLED' && visit.status !== 'COMPLETED' && (
          <DropdownMenuItem onClick={() => onCancelVisit(visit)}>
            <XCircle className="w-3.5 h-3.5 mr-2" />
            Cancel visit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setDeleteTarget(visit)}
              className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2" />
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const renderModeQuickAction = (visit) => {
    if (visit.meeting_mode === 'ONLINE') {
      const joinUrl = getJoinUrl(visit.location_details);
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            if (joinUrl) {
              window.open(joinUrl, '_blank', 'noopener,noreferrer');
            } else {
              toast.info(visit.location_details || 'No meeting link added yet');
            }
          }}
          className="h-7 px-2.5 text-xs rounded-lg border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 gap-1"
        >
          <Video className="w-3 h-3" />
          Join
        </Button>
      );
    }

    if (visit.location_details) {
      const mapsUrl = getDirectionsUrl(visit.location_details);
      return (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline truncate max-w-[160px]"
          title={visit.location_details}
        >
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="truncate">Get directions</span>
          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
        </a>
      );
    }

    return null;
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />;
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
    );
  };

  const renderCardsView = () => (
    <div className="space-y-6">
      {groupedVisits.map(({ group, items }) => (
        <section key={group} aria-label={`${group} visits`} className="space-y-3">
          <div
            className={cn(
              'sticky top-0 z-10 px-3 py-2 rounded-lg border text-xs font-semibold uppercase tracking-wider flex items-center justify-between backdrop-blur-sm',
              GROUP_STYLE[group]
            )}
          >
            <span>{group}</span>
            <span className="px-2 py-0.5 rounded-full bg-white/80 text-slate-700 tabular-nums">
              {items.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((visit) => {
              const smart = computeSmartVisitStatus(visit);
              const primary = getPrimaryAction(visit);
              const PrimaryIcon = primary.Icon;
              const totalActions = Number(visit.total_actions) || 0;
              const pendingActions = Number(visit.pending_actions) || 0;
              const completedActions = Math.max(0, totalActions - pendingActions);
              const progressPct =
                totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;
              const findingsCount = Number(visit.findings_count) || 0;

              return (
                <article
                  key={visit.id}
                  onClick={() => onOpenDetail(visit, 'overview')}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail(visit, 'overview');
                    }
                  }}
                  className={cn(
                    'group bg-white rounded-[12px] border border-slate-200 border-l-4 p-4 h-full flex flex-col justify-between gap-3.5 cursor-pointer',
                    'shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-300 transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                    smart.stripeCls
                  )}
                >
                  {/* Top: Purpose + Customer + Status */}
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {visit.purpose || visit.title}
                        </h3>
                        <p className="text-[13px] text-slate-500 truncate mt-0.5">
                          {visit.customer_name}
                          {visit.visit_code ? ` · ${visit.visit_code}` : ''}
                        </p>
                      </div>
                      <SmartVisitStatusBadge visit={visit} />
                    </div>

                    {/* Relative time + Mode */}
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span
                        className="font-medium text-slate-700"
                        title={getFullVisitDateTime(
                          visit.visit_date,
                          visit.start_time,
                          visit.end_time
                        )}
                      >
                        {getRelativeVisitTime(visit.visit_date, visit.start_time)}
                      </span>
                      <MeetingModeBadge mode={visit.meeting_mode} />
                    </div>

                    {/* Location / Join quick link */}
                    <div className="min-h-[24px] flex items-center justify-between gap-2">
                      {renderModeQuickAction(visit) || (
                        <span className="text-xs text-slate-400 truncate">
                          {visit.contact_name ? `Contact: ${visit.contact_name}` : 'No location details'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom: Progress bar + Avatars + Actions */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    {/* Actions / Findings progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[12px] text-slate-500 tabular-nums">
                        <span>
                          Actions: <strong className="text-slate-700">{completedActions}/{totalActions}</strong>
                        </span>
                        {findingsCount > 0 && (
                          <span className="text-teal-700 font-medium">
                            {findingsCount} finding{findingsCount > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            progressPct === 100 && totalActions > 0 ? 'bg-emerald-500' : 'bg-blue-600'
                          )}
                          style={{ width: `${totalActions > 0 ? Math.max(8, progressPct) : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <AvatarStack
                        hostName={visit.created_by_name || visit.created_by}
                        participantCount={visit.participant_count}
                      />
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          size="sm"
                          variant={primary.variant}
                          onClick={() => {
                            if (primary.mode === 'start') {
                              onStartVisit(visit);
                            } else {
                              onOpenDetail(visit, primary.mode === 'notes' ? 'notes' : 'overview');
                            }
                          }}
                          className={cn(
                            'h-8 px-2.5 text-xs rounded-lg gap-1.5',
                            primary.variant === 'default' && 'bg-blue-600 hover:bg-blue-700 text-white'
                          )}
                        >
                          <PrimaryIcon className="w-3.5 h-3.5" />
                          {primary.label}
                        </Button>
                        {renderOverflowMenu(visit)}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );

  const renderTableView = () => (
    <div className="bg-white rounded-[12px] border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="overflow-x-auto max-h-[68vh] overflow-y-auto">
        <table className="w-full text-[14px] text-left border-collapse">
          <thead className="sticky top-0 z-20 bg-slate-50 text-[12px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 shadow-[0_1px_0_rgba(226,232,240,1)]">
            <tr>
              <th className="w-10 px-4 py-3">
                <Checkbox
                  aria-label="Select all visits"
                  checked={allSelected}
                  onCheckedChange={toggleSelectAll}
                />
              </th>
              <th
                className="px-4 py-3"
                aria-sort={
                  sortConfig.key === 'title'
                    ? sortConfig.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort('title')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  Visit & Customer
                  {renderSortIcon('title')}
                </button>
              </th>
              <th
                className="px-4 py-3"
                aria-sort={
                  sortConfig.key === 'date'
                    ? sortConfig.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort('date')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  When
                  {renderSortIcon('date')}
                </button>
              </th>
              <th className="px-4 py-3">Mode & Location</th>
              <th className="px-4 py-3">Team</th>
              <th
                className="px-4 py-3"
                aria-sort={
                  sortConfig.key === 'status'
                    ? sortConfig.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  Status
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>

          {groupedVisits.map(({ group, items }) => (
            <tbody key={group} className="divide-y divide-slate-100">
              <tr className={cn('sticky top-[41px] z-10 border-y', GROUP_STYLE[group])}>
                <td colSpan={7} className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider">
                  <div className="flex items-center justify-between">
                    <span>{group}</span>
                    <span className="tabular-nums opacity-80">{items.length}</span>
                  </div>
                </td>
              </tr>

              {items.map((visit) => {
                const isSelected = selectedIds.includes(visit.id);
                const primary = getPrimaryAction(visit);
                const PrimaryIcon = primary.Icon;
                const totalActions = Number(visit.total_actions) || 0;
                const pendingActions = Number(visit.pending_actions) || 0;
                const completedActions = Math.max(0, totalActions - pendingActions);

                return (
                  <tr
                    key={visit.id}
                    onClick={() => onOpenDetail(visit, 'overview')}
                    className={cn(
                      'group cursor-pointer transition-colors hover:bg-blue-50/40',
                      isSelected && 'bg-blue-50/60'
                    )}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${visit.purpose || visit.title}`}
                        checked={isSelected}
                        onCheckedChange={() => toggleSelectOne(visit.id)}
                      />
                    </td>

                    <td className="px-4 py-3 min-w-[220px]">
                      <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {visit.purpose || visit.title}
                      </div>
                      <div className="text-[12px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span className="truncate">{visit.customer_name}</span>
                        {visit.visit_code && (
                          <span className="font-mono text-[11px] text-slate-400">
                            · {visit.visit_code}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div
                        className="text-[13px] font-medium text-slate-800"
                        title={getFullVisitDateTime(
                          visit.visit_date,
                          visit.start_time,
                          visit.end_time
                        )}
                      >
                        {getRelativeVisitTime(visit.visit_date, visit.start_time)}
                      </div>
                      {totalActions > 0 && (
                        <div className="text-[12px] text-slate-500 tabular-nums mt-0.5">
                          {completedActions}/{totalActions} actions
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <MeetingModeBadge mode={visit.meeting_mode} />
                        {renderModeQuickAction(visit)}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <AvatarStack
                        hostName={visit.created_by_name || visit.created_by}
                        participantCount={visit.participant_count}
                      />
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <SmartVisitStatusBadge visit={visit} />
                    </td>

                    <td
                      className="px-4 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={primary.variant}
                          onClick={() => {
                            if (primary.mode === 'start') {
                              onStartVisit(visit);
                            } else {
                              onOpenDetail(visit, primary.mode === 'notes' ? 'notes' : 'overview');
                            }
                          }}
                          className={cn(
                            'h-8 px-2.5 text-xs rounded-lg gap-1.5',
                            primary.variant === 'default' && 'bg-blue-600 hover:bg-blue-700 text-white'
                          )}
                        >
                          <PrimaryIcon className="w-3.5 h-3.5" />
                          {primary.label}
                        </Button>
                        {renderOverflowMenu(visit)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="bg-blue-50 border border-blue-200 rounded-[12px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="text-sm font-medium text-blue-900">
            {selectedIds.length} visit{selectedIds.length > 1 ? 's' : ''} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canUpdate && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white border-blue-200 text-blue-700 hover:bg-blue-100 rounded-lg text-xs"
                onClick={async () => {
                  await onBulkComplete(selectedIds);
                  setSelectedIds([]);
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Mark Completed
              </Button>
            )}
            {canUpdate && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg text-xs"
                onClick={async () => {
                  await onBulkCancel(selectedIds);
                  setSelectedIds([]);
                }}
              >
                <XCircle className="w-3.5 h-3.5 mr-1.5" />
                Cancel Selected
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs"
              onClick={handleExportSelectedCsv}
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-slate-600"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Mobile: Always show cards; Desktop: respect layoutMode */}
      <div className="md:hidden">{renderCardsView()}</div>
      <div className="hidden md:block">
        {layoutMode === 'grid' ? renderCardsView() : renderTableView()}
      </div>

      {pagination?.totalPages > 1 && (
        <div className="pt-2">
          <Pagination
            currentPage={page}
            totalPages={pagination.totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete customer visit?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove{' '}
              <strong className="text-slate-900">
                {deleteTarget?.purpose || deleteTarget?.title}
              </strong>{' '}
              ({deleteTarget?.visit_code}). You will have 5 seconds to undo after confirming.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep visit</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => {
                if (deleteTarget) {
                  onDeleteVisit(deleteTarget);
                  setDeleteTarget(null);
                }
              }}
            >
              Delete visit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
