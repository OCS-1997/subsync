/* eslint-disable react/prop-types */
import { MapPin, Video, Building2 } from 'lucide-react';

export const VISIT_STATUS_META = {
  SCHEDULED: {
    label: 'Scheduled',
    dot: 'bg-blue-500',
    cls: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 ring-1 ring-inset ring-blue-600/20 dark:ring-blue-400/30',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    dot: 'bg-amber-500',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 ring-1 ring-inset ring-amber-600/20 dark:ring-amber-400/30',
  },
  COMPLETED: {
    label: 'Completed',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 ring-1 ring-inset ring-emerald-600/20 dark:ring-emerald-400/30',
  },
  CANCELLED: {
    label: 'Cancelled',
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 ring-1 ring-inset ring-rose-600/20 dark:ring-rose-400/30',
  },
  RESCHEDULED: {
    label: 'Rescheduled',
    dot: 'bg-purple-500',
    cls: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 ring-1 ring-inset ring-purple-600/20 dark:ring-purple-400/30',
  },
};

export const MODE_META = {
  CUSTOMER_LOCATION: {
    label: 'Customer Location',
    Icon: MapPin,
    cls: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 ring-1 ring-inset ring-teal-600/20 dark:ring-teal-400/30',
  },
  ONLINE: {
    label: 'Online Meeting',
    Icon: Video,
    cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 ring-1 ring-inset ring-indigo-600/20 dark:ring-indigo-400/30',
  },
  OCS_OFFICE: {
    label: 'At OCS Office',
    Icon: Building2,
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-inset ring-slate-500/20 dark:ring-slate-600/40',
  },
};

export const OUTCOME_META = {
  POSITIVE: {
    label: 'Positive',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 ring-1 ring-inset ring-emerald-600/20',
  },
  NEUTRAL: {
    label: 'Neutral',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-inset ring-slate-500/20',
  },
  NEEDS_ATTENTION: {
    label: 'Needs Attention',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 ring-1 ring-inset ring-amber-600/20',
  },
  ESCALATED: {
    label: 'Escalated',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 ring-1 ring-inset ring-rose-600/20',
  },
  DEAL_PROGRESSED: {
    label: 'Deal Progressed',
    cls: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 ring-1 ring-inset ring-blue-600/20',
  },
  FOLLOW_UP_REQUIRED: {
    label: 'Follow-up Required',
    cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 ring-1 ring-inset ring-indigo-600/20',
  },
};

export const ACTION_STATUS_META = {
  PENDING: {
    label: 'Pending',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  COMPLETED: {
    label: 'Completed',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  CANCELLED: {
    label: 'Cancelled',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  },
};

export const PRIORITY_META = {
  LOW: {
    label: 'Low',
    cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 ring-1 ring-inset ring-slate-500/20',
  },
  MEDIUM: {
    label: 'Medium',
    cls: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 ring-1 ring-inset ring-blue-600/20',
  },
  HIGH: {
    label: 'High',
    cls: 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 ring-1 ring-inset ring-orange-600/20',
  },
  URGENT: {
    label: 'Urgent',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 ring-1 ring-inset ring-rose-600/20',
  },
};

export const FINDING_TYPE_META = {
  OPPORTUNITY: {
    label: 'Opportunity',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 ring-1 ring-inset ring-emerald-600/20',
  },
  UPSELL: {
    label: 'Upsell',
    cls: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 ring-1 ring-inset ring-teal-600/20',
  },
  CONCERN: {
    label: 'Customer Concern',
    cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 ring-1 ring-inset ring-amber-600/20',
  },
  SUPPORT_ISSUE: {
    label: 'Support Issue',
    cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 ring-1 ring-inset ring-rose-600/20',
  },
};

export function VisitStatusBadge({ status }) {
  const meta = VISIT_STATUS_META[status] || {
    label: status,
    dot: 'bg-slate-400',
    cls: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${meta.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function MeetingModeBadge({ mode }) {
  const meta = MODE_META[mode] || {
    label: mode,
    Icon: MapPin,
    cls: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20',
  };
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium ${meta.cls}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function OutcomeBadge({ outcome }) {
  const meta = OUTCOME_META[outcome];
  if (!meta) return null;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

export function FindingTypeBadge({ type }) {
  const meta = FINDING_TYPE_META[type] || FINDING_TYPE_META.OPPORTUNITY;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

export function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export function isActionOverdue(action) {
  if (!action?.due_date) return false;
  if (!['PENDING', 'IN_PROGRESS'].includes(action.status)) return false;
  return String(action.due_date).slice(0, 10) < new Date().toISOString().slice(0, 10);
}

export function formatVisitDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = String(timeStr).split(':');
  const hour = parseInt(h, 10);
  if (Number.isNaN(hour)) return timeStr;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

function toLocalYmd(dateInput) {
  if (!dateInput) return '';
  const s = String(dateInput);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function computeSmartVisitStatus(visit) {
  const raw = visit?.status;
  if (raw === 'CANCELLED') {
    return {
      key: 'CANCELLED',
      label: 'Cancelled',
      dot: 'bg-slate-400',
      cls: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',
      stripeCls: 'border-l-slate-300',
    };
  }
  if (raw === 'COMPLETED') {
    return {
      key: 'COMPLETED',
      label: 'Completed',
      dot: 'bg-emerald-500',
      cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
      stripeCls: 'border-l-emerald-500',
    };
  }

  const visitYmd = toLocalYmd(visit?.visit_date);
  const todayYmd = getTodayYmd();

  if (visitYmd && visitYmd < todayYmd) {
    return {
      key: 'OVERDUE',
      label: 'Overdue (report pending)',
      dot: 'bg-rose-500',
      cls: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
      stripeCls: 'border-l-rose-500',
    };
  }
  if (visitYmd && visitYmd === todayYmd) {
    return {
      key: 'TODAY',
      label: raw === 'IN_PROGRESS' ? 'Today · In Progress' : 'Today',
      dot: 'bg-amber-500',
      cls: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
      stripeCls: 'border-l-amber-500',
    };
  }

  return {
    key: 'SCHEDULED',
    label: 'Scheduled',
    dot: 'bg-blue-600',
    cls: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20',
    stripeCls: 'border-l-blue-600',
  };
}

export function SmartVisitStatusBadge({ visit }) {
  const meta = computeSmartVisitStatus(visit);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${meta.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function getVisitTimeGroup(visit) {
  const smart = computeSmartVisitStatus(visit);
  if (smart.key === 'OVERDUE') return 'Overdue';

  const visitYmd = toLocalYmd(visit?.visit_date);
  if (!visitYmd) return 'Later';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = visitYmd.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) return 'Later'; // Completed/cancelled past visits go to Later (or Past)
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays <= 7) return 'This Week';
  return 'Later';
}

export function getRelativeVisitTime(dateStr, startTime) {
  const visitYmd = toLocalYmd(dateStr);
  if (!visitYmd) return '—';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = visitYmd.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  const timePart = startTime ? `, ${formatTime(startTime)}` : '';
  if (diffDays === 0) return `Today${timePart}`;
  if (diffDays === 1) return `Tomorrow${timePart}`;
  if (diffDays === -1) return `Yesterday${timePart}`;
  if (diffDays < -1 && diffDays >= -7) return `${Math.abs(diffDays)}d ago${timePart}`;

  const dateLabel = target.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${dateLabel}${timePart}`;
}

export function getFullVisitDateTime(dateStr, startTime, endTime) {
  const visitYmd = toLocalYmd(dateStr);
  if (!visitYmd) return '—';
  const [y, m, d] = visitYmd.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const fullDate = target.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  if (!startTime) return fullDate;
  const start = formatTime(startTime);
  const end = endTime ? ` – ${formatTime(endTime)}` : '';
  return `${fullDate} · ${start}${end}`;
}

export function AvatarStack({ hostName, participantCount = 0, participants = [] }) {
  const extraCount = participants.length > 0
    ? Math.max(0, participants.length - 2)
    : Math.max(0, Number(participantCount) || 0);

  const visiblePeople = participants.length > 0
    ? participants.slice(0, 2).map((p) => p.name || p.username)
    : [];

  return (
    <div className="flex items-center -space-x-1.5" title={hostName ? `Host: ${hostName}` : undefined}>
      {hostName && (
        <span
          className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white"
          title={`Host: ${hostName}`}
        >
          {getInitials(hostName)}
        </span>
      )}
      {visiblePeople.map((name, idx) => (
        <span
          key={`${name}-${idx}`}
          className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white"
          title={name}
        >
          {getInitials(name)}
        </span>
      ))}
      {extraCount > 0 && (
        <span
          className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white"
          title={`${extraCount} more attendee${extraCount > 1 ? 's' : ''}`}
        >
          +{extraCount}
        </span>
      )}
    </div>
  );
}
