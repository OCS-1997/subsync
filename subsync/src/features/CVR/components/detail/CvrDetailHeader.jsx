/* eslint-disable react/prop-types */
import { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  Calendar,
  Clock,
  MapPin,
  Video,
  ExternalLink,
  MoreHorizontal,
  Edit3,
  Trash2,
  Printer,
  CopyPlus,
  CalendarClock,
  XCircle,
  Play,
  FileEdit,
  Plus,
  CalendarPlus,
  Lock,
} from 'lucide-react';
import { Breadcrumb } from '@/components/ui/breadcrumb.jsx';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import {
  SmartVisitStatusBadge,
  MeetingModeBadge,
  formatVisitDate,
  formatTime,
} from '../CvrBadges';

function getDurationLabel(startTime, endTime) {
  if (!startTime || !endTime) return null;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return null;
  const mins = eh * 60 + em - (sh * 60 + sm);
  if (mins <= 0) return null;
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

function getLiveCountdownChip(visit) {
  if (!visit?.visit_date) return null;
  if (visit.status === 'COMPLETED') {
    return { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (visit.status === 'CANCELLED') {
    return { label: 'Cancelled', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  }

  const datePart = String(visit.visit_date).slice(0, 10);
  const timePart = visit.start_time ? String(visit.start_time).slice(0, 5) : '09:00';
  const startDt = new Date(`${datePart}T${timePart}:00`);
  if (Number.isNaN(startDt.getTime())) return null;

  const diffMs = startDt.getTime() - Date.now();
  const absMins = Math.round(Math.abs(diffMs) / 60000);

  if (diffMs > 0) {
    if (absMins < 60) {
      return { label: `Starts in ${absMins}m`, cls: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
    const hrs = Math.floor(absMins / 60);
    const remMins = absMins % 60;
    if (hrs < 24) {
      return {
        label: `Starts in ${hrs}h${remMins ? ` ${remMins}m` : ''}`,
        cls: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    }
    const days = Math.round(hrs / 24);
    return {
      label: days === 1 ? 'Tomorrow' : `In ${days} days`,
      cls: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }

  // Past start time and not completed
  const daysOverdue = Math.floor(absMins / (60 * 24));
  if (daysOverdue >= 1) {
    return {
      label: `Overdue by ${daysOverdue} day${daysOverdue > 1 ? 's' : ''}`,
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  return { label: 'Today · In window', cls: 'bg-amber-50 text-amber-800 border-amber-200' };
}

export function hasVisitStarted(visit) {
  if (!visit?.visit_date) return true;
  const datePart = String(visit.visit_date).slice(0, 10);
  const timePart = visit.start_time ? String(visit.start_time).slice(0, 5) : '00:00';
  const startDt = new Date(`${datePart}T${timePart}:00`);
  if (Number.isNaN(startDt.getTime())) return true;
  return Date.now() >= startDt.getTime();
}

function downloadIcs(visit) {
  const datePart = String(visit.visit_date || '').slice(0, 10).replace(/-/g, '');
  const sTime = (visit.start_time || '09:00').slice(0, 5).replace(':', '') + '00';
  const eTime = (visit.end_time || '10:00').slice(0, 5).replace(':', '') + '00';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SubSync//CVR//EN',
    'BEGIN:VEVENT',
    `UID:cvr-${visit.id}@subsync`,
    `DTSTART:${datePart}T${sTime}`,
    `DTEND:${datePart}T${eTime}`,
    `SUMMARY:${visit.purpose || visit.title} (${visit.customer_name || ''})`,
    `DESCRIPTION:${(visit.agenda || '').replace(/\n/g, '\\n')}`,
    `LOCATION:${visit.location_details || ''}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${visit.visit_code || `visit-${visit.id}`}.ics`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success('Calendar invite (.ics) downloaded');
}

function getGoogleCalendarUrl(visit) {
  const datePart = String(visit.visit_date || '').slice(0, 10).replace(/-/g, '');
  const sTime = (visit.start_time || '09:00').slice(0, 5).replace(':', '') + '00';
  const eTime = (visit.end_time || '10:00').slice(0, 5).replace(':', '') + '00';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${visit.purpose || visit.title} — ${visit.customer_name || ''}`,
    dates: `${datePart}T${sTime}/${datePart}T${eTime}`,
    details: visit.agenda || '',
    location: visit.location_details || '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function getOutlookCalendarUrl(visit) {
  const datePart = String(visit.visit_date || '').slice(0, 10);
  const startIso = `${datePart}T${(visit.start_time || '09:00').slice(0, 5)}:00`;
  const endIso = `${datePart}T${(visit.end_time || '10:00').slice(0, 5)}:00`;
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: `${visit.purpose || visit.title} — ${visit.customer_name || ''}`,
    startdt: startIso,
    enddt: endIso,
    body: visit.agenda || '',
    location: visit.location_details || '',
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export default function CvrDetailHeader({
  visit,
  basePath,
  prepProgress = 0,
  canUpdate = false,
  canDocument = false,
  canDelete = false,
  onStartMeeting,
  onDocumentMeeting,
  onAddFollowUp,
  onEdit,
  onDuplicate,
  onReschedule,
  onCancelVisit,
  onDeleteVisit,
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isStickyCompact, setIsStickyCompact] = useState(false);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsStickyCompact(!entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const countdown = getLiveCountdownChip(visit);
  const durationLabel = getDurationLabel(visit.start_time, visit.end_time);
  const visitStarted = hasVisitStarted(visit);
  const isOnline = visit.meeting_mode === 'ONLINE';
  const isUrlLocation = /^https?:\/\//i.test(visit.location_details || '');

  // Determine primary context-aware CTA
  const isDocumented = Boolean(visit.discussion_summary) || visit.status === 'COMPLETED';
  let primaryAction = {
    label: 'Start Meeting',
    Icon: Play,
    onClick: onStartMeeting,
    disabled: false,
    title: 'Start meeting and mark as In Progress',
  };
  if (isDocumented) {
    primaryAction = {
      label: 'Add Follow-up',
      Icon: Plus,
      onClick: onAddFollowUp,
      disabled: false,
      title: 'Add a follow-up action',
    };
  } else if (visit.status === 'IN_PROGRESS' || visitStarted) {
    primaryAction = {
      label: 'Document Meeting',
      Icon: FileEdit,
      onClick: onDocumentMeeting,
      disabled: !canDocument,
      title: canDocument ? 'Document meeting notes (D)' : 'You do not have permission to document',
    };
  } else if (!visitStarted && visit.status === 'SCHEDULED') {
    primaryAction = {
      label: 'Start Meeting',
      Icon: Play,
      onClick: onStartMeeting,
      disabled: !canUpdate,
      title: 'Start meeting early',
    };
  }

  const PrimaryIcon = primaryAction.Icon;

  // Lifecycle Stepper computation
  const totalActions = visit.follow_up_actions?.length || 0;
  const closedActions = (visit.follow_up_actions || []).filter((a) =>
    ['COMPLETED', 'CANCELLED'].includes(a.status)
  ).length;
  const allFollowUpsClosed = totalActions > 0 && closedActions === totalActions;
  const meetingHeld = visit.status === 'IN_PROGRESS' || isDocumented || visitStarted;

  const steps = [
    { id: 'scheduled', label: 'Scheduled', done: true, blocked: false },
    { id: 'prepared', label: 'Prepared', done: prepProgress >= 100 || Boolean(visit.agenda), blocked: false },
    { id: 'held', label: 'Meeting Held', done: meetingHeld, blocked: visit.status === 'CANCELLED' },
    { id: 'documented', label: 'Documented', done: isDocumented, blocked: !visitStarted && visit.status === 'SCHEDULED' },
    { id: 'closed', label: 'Follow-ups Closed', done: allFollowUpsClosed, blocked: totalActions === 0 && !isDocumented },
  ];
  const currentStepIdx = steps.findIndex((s) => !s.done);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(visit.visit_code || '');
    setCopiedCode(true);
    toast.success(`Copied ${visit.visit_code}`);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = () => {
    if (!visit.location_details) return;
    navigator.clipboard?.writeText(visit.location_details);
    setCopiedLink(true);
    toast.success('Meeting link copied');
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const renderOverflowMenu = () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="More visit actions"
          className="h-9 w-9 rounded-lg border-slate-200 text-slate-600"
        >
          <MoreHorizontal className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onDuplicate}>
          <CopyPlus className="w-4 h-4 mr-2" />
          Duplicate Visit
        </DropdownMenuItem>
        {canUpdate && (
          <DropdownMenuItem onClick={onReschedule}>
            <CalendarClock className="w-4 h-4 mr-2" />
            Reschedule
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" />
          Export PDF
        </DropdownMenuItem>
        {canUpdate && visit.status !== 'CANCELLED' && visit.status !== 'COMPLETED' && (
          <DropdownMenuItem onClick={onCancelVisit}>
            <XCircle className="w-4 h-4 mr-2" />
            Cancel Visit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setDeleteOpen(true)}
              className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Visit
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

      {/* Sticky Compact Header on Scroll */}
      {isStickyCompact && (
        <div className="fixed top-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 shadow-sm">
          <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-semibold text-sm text-slate-900 truncate">
                {visit.purpose || visit.title}
              </span>
              <SmartVisitStatusBadge visit={visit} />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                disabled={primaryAction.disabled}
                onClick={primaryAction.onClick}
                className="h-8 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5"
              >
                <PrimaryIcon className="w-3.5 h-3.5" />
                {primaryAction.label}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Header */}
      <div className="space-y-4">
        <Breadcrumb
          className="mb-0"
          items={[
            { label: 'Customer Visits (CVR)', href: basePath },
            { label: visit.purpose || visit.title || `Visit #${visit.id}` },
          ]}
        />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] leading-tight font-semibold text-slate-900 tracking-tight">
                {visit.purpose || visit.title}
              </h1>
              {visit.visit_code && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  title="Copy CVR code"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {visit.visit_code}
                  {copiedCode ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
              )}
              {countdown && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border',
                    countdown.cls
                  )}
                >
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {countdown.label}
                </span>
              )}
            </div>
            <p className="text-[14px] text-slate-500">
              {visit.customer_name}
              {visit.customer_company && visit.customer_company !== visit.customer_name
                ? ` · ${visit.customer_company}`
                : ''}
              {visit.meeting_type ? ` · ${visit.meeting_type}` : ''}
            </p>
          </div>

          {/* Desktop Action Hierarchy */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {canUpdate && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onEdit}
                title="Edit visit (E)"
                className="h-9 rounded-lg border-slate-200 text-slate-700"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                Edit
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={primaryAction.disabled}
              onClick={primaryAction.onClick}
              title={primaryAction.title}
              className="h-9 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm gap-1.5"
            >
              <PrimaryIcon className="w-3.5 h-3.5" />
              {primaryAction.label}
            </Button>
            {renderOverflowMenu()}
          </div>
        </div>

        {/* Clean 4-Item Meta Row + Add to Calendar */}
        <div className="bg-white rounded-[12px] border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-center">
          <div className="space-y-0.5">
            <div className="text-[12px] uppercase tracking-wider font-medium text-slate-400">
              Date
            </div>
            <div className="text-[14px] font-medium text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              {formatVisitDate(visit.visit_date)}
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="text-[12px] uppercase tracking-wider font-medium text-slate-400">
              Time & Duration
            </div>
            <div className="text-[14px] font-medium text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                {visit.start_time ? formatTime(visit.start_time) : 'TBD'}
                {visit.end_time ? ` – ${formatTime(visit.end_time)}` : ''}
                {durationLabel ? ` (${durationLabel})` : ''}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[12px] uppercase tracking-wider font-medium text-slate-400">
              Mode
            </div>
            <MeetingModeBadge mode={visit.meeting_mode} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="text-[12px] uppercase tracking-wider font-medium text-slate-400">
              Location
            </div>
            {isOnline ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (isUrlLocation) {
                      window.open(visit.location_details, '_blank', 'noopener,noreferrer');
                    } else {
                      toast.info(visit.location_details || 'No meeting link provided');
                    }
                  }}
                  className="h-7 px-2.5 text-xs rounded-lg border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 gap-1"
                >
                  <Video className="w-3 h-3" />
                  Join
                </Button>
                {visit.location_details && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleCopyLink}
                    className="h-7 px-2 text-xs text-slate-600 gap-1"
                  >
                    {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    Copy link
                  </Button>
                )}
              </div>
            ) : visit.location_details ? (
              <a
                href={
                  isUrlLocation
                    ? visit.location_details
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.location_details)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:underline truncate max-w-full"
                title={visit.location_details}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{visit.location_details}</span>
                <span className="text-xs shrink-0">· Open in Maps</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            ) : (
              <span className="text-sm text-slate-400">Not specified</span>
            )}
          </div>

          <div className="flex sm:justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs rounded-lg gap-1.5">
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Add to calendar
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => downloadIcs(visit)}>
                  Download .ics file
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => window.open(getGoogleCalendarUrl(visit), '_blank', 'noopener,noreferrer')}
                >
                  Google Calendar
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => window.open(getOutlookCalendarUrl(visit), '_blank', 'noopener,noreferrer')}
                >
                  Outlook Calendar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Horizontal Lifecycle Stepper */}
        <nav aria-label="Visit lifecycle progress" className="bg-white rounded-[12px] border border-slate-200 px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-x-auto">
          <ol className="flex items-center justify-between min-w-[600px] gap-2">
            {steps.map((step, idx) => {
              const isCurrent = idx === currentStepIdx;
              return (
                <li key={step.id} className="flex items-center gap-2 flex-1 last:flex-initial">
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center border',
                        step.done
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                          : step.blocked
                          ? 'bg-slate-100 border-slate-200 text-slate-400'
                          : isCurrent
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-300 text-slate-500'
                      )}
                    >
                      {step.done ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : step.blocked ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium whitespace-nowrap',
                        step.done
                          ? 'text-slate-800'
                          : isCurrent
                          ? 'text-blue-700 font-semibold'
                          : 'text-slate-400'
                      )}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={cn(
                        'h-px flex-1 mx-1',
                        step.done ? 'bg-emerald-300' : 'bg-slate-200'
                      )}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-4 py-3 flex items-center gap-2 shadow-lg">
        <Button
          type="button"
          disabled={primaryAction.disabled}
          onClick={primaryAction.onClick}
          className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-lg gap-1.5"
        >
          <PrimaryIcon className="w-4 h-4" />
          {primaryAction.label}
        </Button>
        {canUpdate && (
          <Button type="button" variant="outline" onClick={onEdit} className="h-10 rounded-lg">
            Edit
          </Button>
        )}
        {renderOverflowMenu()}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete customer visit?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{visit.purpose || visit.title}</strong> ({visit.visit_code}) along with its findings and follow-up actions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => {
                setDeleteOpen(false);
                onDeleteVisit();
              }}
            >
              Delete Visit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
