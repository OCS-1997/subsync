/* eslint-disable react/prop-types */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Copy,
  MessageCircle,
  ExternalLink,
  Users,
  UserPlus,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { cvrService } from '../../services/cvrService';
import { getInitials, formatVisitDate } from '../CvrBadges';

export default function CvrDetailSidebar({
  visit,
  username,
  users = [],
  prepProgress = 0,
  lastContactedDate = null,
  canUpdate = false,
  onVisitUpdated,
}) {
  const [addingParticipant, setAddingParticipant] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [savingParticipant, setSavingParticipant] = useState(false);

  const totalActions = visit.follow_up_actions?.length || 0;
  const completedActions = (visit.follow_up_actions || []).filter(
    (a) => a.status === 'COMPLETED'
  ).length;
  const isDocumented = Boolean(visit.discussion_summary);

  const contacts =
    Array.isArray(visit.customer_contacts) && visit.customer_contacts.length > 0
      ? visit.customer_contacts
      : visit.contact_name || visit.contact_email || visit.contact_phone
      ? [
          {
            id: 'primary',
            name: visit.contact_name || 'Primary Contact',
            tag: 'Primary',
            email: visit.contact_email,
            phone: visit.contact_phone,
          },
        ]
      : [];

  const participants = visit.participants || [];
  const existingUsernames = new Set([
    visit.created_by,
    ...participants.map((p) => p.username),
  ]);
  const availableUsers = users.filter((u) => !existingUsernames.has(u.username));

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(`${label} copied`);
  };

  const handleAddParticipant = async () => {
    if (!selectedUser) return;
    setSavingParticipant(true);
    try {
      const nextList = [...participants.map((p) => p.username), selectedUser];
      await cvrService.updateVisit(visit.id, { participants: nextList });
      toast.success('Participant added');
      setSelectedUser('');
      setAddingParticipant(false);
      onVisitUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add participant');
    } finally {
      setSavingParticipant(false);
    }
  };

  return (
    <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
      {/* 1. Customer & Contacts Card */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0">
              {getInitials(visit.customer_name)}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                Customer
              </div>
              <div className="text-[15px] font-semibold text-slate-900 truncate">
                {visit.customer_name}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {visit.customer_company || 'Enterprise Account'} · Owner:{' '}
                {visit.created_by_name || visit.created_by}
              </div>
            </div>
          </div>
          {visit.customer_id && (
            <Link
              to={`/${username}/dashboard/customers/${visit.customer_id}`}
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1 shrink-0"
              title="Open customer profile"
            >
              Profile
              <ExternalLink className="w-3 h-3" />
            </Link>
          )}
        </div>

        {/* Contacts */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
              Contacts ({contacts.length})
            </span>
            {lastContactedDate && (
              <span className="text-[11px] text-slate-400">
                Last contacted {formatVisitDate(lastContactedDate)}
              </span>
            )}
          </div>

          {contacts.length === 0 ? (
            <p className="text-xs text-slate-400">No contact persons linked.</p>
          ) : (
            <div className="space-y-3">
              {contacts.map((c, idx) => {
                const isPrimary = idx === 0 || String(c.tag || '').toLowerCase() === 'primary';
                const cleanPhone = c.phone ? String(c.phone).replace(/[^\d+]/g, '') : '';
                return (
                  <div
                    key={`${c.id || c.name}-${idx}`}
                    className="rounded-lg border border-slate-100 bg-slate-50/60 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {c.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isPrimary && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                            Primary
                          </span>
                        )}
                        {c.tag && !isPrimary && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-600 text-[10px] font-medium">
                            {c.tag}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.phone && (
                        <>
                          <a
                            href={`tel:${c.phone}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            <Phone className="w-3 h-3 text-slate-500" />
                            Call
                          </a>
                          <a
                            href={`https://wa.me/${cleanPhone.replace(/^\+/, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                        </>
                      )}
                      {c.email && (
                        <>
                          <a
                            href={`mailto:${c.email}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-xs text-blue-600 hover:bg-blue-50"
                          >
                            <Mail className="w-3 h-3" />
                            Email
                          </a>
                          <button
                            type="button"
                            aria-label={`Copy email for ${c.name}`}
                            onClick={() => handleCopy(c.email, 'Email')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. Combined Progress Card */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <h2 className="text-[16px] font-semibold text-slate-900">Visit Progress</h2>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-lg font-semibold text-slate-900 tabular-nums">{prepProgress}%</div>
            <div className="text-[11px] text-slate-500">Prep Checklist</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div
              className={cn(
                'text-sm font-semibold',
                isDocumented ? 'text-emerald-700' : 'text-amber-700'
              )}
            >
              {isDocumented ? 'Documented' : 'Pending'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Meeting Notes</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-lg font-semibold text-slate-900 tabular-nums">
              {completedActions}/{totalActions}
            </div>
            <div className="text-[11px] text-slate-500">Actions Done</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-lg font-semibold text-slate-900 tabular-nums">
              {visit.findings?.length || 0}
            </div>
            <div className="text-[11px] text-slate-500">Findings</div>
          </div>
        </div>
      </section>

      {/* 3. Participants Card */}
      <section className="bg-white rounded-[12px] border border-slate-200 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-semibold text-slate-900 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-600" />
            Participants ({participants.length + 1})
          </h2>
          {canUpdate && availableUsers.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAddingParticipant((p) => !p)}
              className="h-7 px-2 text-xs text-blue-600 hover:bg-blue-50 rounded-lg gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add
            </Button>
          )}
        </div>

        {addingParticipant && (
          <div className="flex items-center gap-1.5 pb-1">
            <select
              aria-label="Select participant to add"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="flex-1 h-8 px-2 text-xs rounded-lg border border-slate-200 bg-white"
            >
              <option value="">Choose team member...</option>
              {availableUsers.map((u) => (
                <option key={u.username} value={u.username}>
                  {u.name || u.username}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              disabled={!selectedUser || savingParticipant}
              onClick={handleAddParticipant}
              className="h-8 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg"
            >
              <Check className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        <ul className="space-y-2.5">
          {/* Host row (always shown with Host badge, never "Invited") */}
          <li className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                {getInitials(visit.created_by_name || visit.created_by)}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-900 truncate">
                  {visit.created_by_name || visit.created_by}
                </div>
                <div className="text-[11px] text-slate-400">Organizer</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold">
              Host
            </span>
          </li>

          {participants
            .filter((p) => p.username !== visit.created_by)
            .map((p) => {
              const pName = p.name || p.username;
              const rsvp = p.attendance_status || 'INVITED';
              const rsvpCls =
                rsvp === 'ATTENDED'
                  ? 'bg-emerald-50 text-emerald-700'
                  : rsvp === 'ABSENT'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600';
              return (
                <li key={p.username} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {getInitials(pName)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 truncate">{pName}</div>
                      {p.role && <div className="text-[11px] text-slate-400">{p.role}</div>}
                    </div>
                  </div>
                  <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-medium', rsvpCls)}>
                    {rsvp === 'ATTENDED' ? 'Attended' : rsvp === 'ABSENT' ? 'Absent' : 'RSVP Pending'}
                  </span>
                </li>
              );
            })}
        </ul>
      </section>
    </aside>
  );
}
