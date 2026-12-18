/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  MapPin,
  Video,
  Building2,
  Users,
  Save,
  Check,
  ExternalLink,
  ChevronsUpDown,
  Plus,
  X,
  User,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { toast } from '@/utils/toast';
import { cvrService } from '../services/cvrService';
import { formatTime } from './CvrBadges';

const DRAFT_KEY = 'cvr_schedule_draft_v1';

const MODES = [
  { value: 'CUSTOMER_LOCATION', label: 'Customer Site', Icon: MapPin, placeholder: 'Client office address...' },
  { value: 'ONLINE', label: 'Online', Icon: Video, placeholder: 'Google Meet / Teams / Zoom link...' },
  { value: 'OCS_OFFICE', label: 'OCS Office', Icon: Building2, placeholder: 'Conference room / floor...' },
];

export default function CvrScheduleDrawer({
  open,
  onOpenChange,
  initialVisit = null,
  mode = 'create', // create | edit | duplicate
  users = [],
  customers = [],
  existingVisits = [],
  onOpenFullPage,
  onSaved,
}) {
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const [localCustomers, setLocalCustomers] = useState([]);
  const [customerContacts, setCustomerContacts] = useState([]);
  const [directoryContacts, setDirectoryContacts] = useState([]);
  const [showCustomContact, setShowCustomContact] = useState(false);
  const [customContact, setCustomContact] = useState({ name: '', email: '', phone: '', tag: '' });
  const [submitting, setSubmitting] = useState(false);

  const allCustomers = customers.length > 0 ? customers : localCustomers;

  useEffect(() => {
    if (open && customers.length === 0 && localCustomers.length === 0) {
      api
        .get('/all-customer-details')
        .then((res) => setLocalCustomers(res.data?.customers || []))
        .catch(() => {});
    }
  }, [open, customers.length, localCustomers.length]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      api
        .get('/contacts', { params: { search: customerQuery.trim(), limit: 15, page: 1 } })
        .then((res) => {
          const rows = res.data?.contacts || [];
          setDirectoryContacts(
            rows.map((c) => ({
              id: c.contact_id,
              companyName: c.company_name || '',
              tag: c.company_name || c.designation || 'Directory',
              name: `${c.first_name || ''} ${c.last_name || ''}`.trim() || c.email || c.contact_id,
              email: c.email || '',
              phone: c.phone_number || '',
            }))
          );
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [open, customerQuery]);

  const [form, setForm] = useState({
    customer_id: '',
    contact_id: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    customer_contacts: [],
    visit_date: new Date().toISOString().slice(0, 10),
    start_time: '10:00',
    end_time: '11:00',
    meeting_mode: 'CUSTOMER_LOCATION',
    location_details: '',
    meeting_type: 'Account Review',
    title: '',
    purpose: '',
    agenda: '',
    participants: [],
  });

  // Load initialVisit or draft when opening
  useEffect(() => {
    if (!open) return;

    if (initialVisit && (mode === 'edit' || mode === 'duplicate')) {
      setForm({
        customer_id: initialVisit.customer_id || '',
        contact_id: initialVisit.contact_id || '',
        contact_name: initialVisit.contact_name || '',
        contact_email: initialVisit.contact_email || '',
        contact_phone: initialVisit.contact_phone || '',
        customer_contacts: Array.isArray(initialVisit.customer_contacts)
          ? initialVisit.customer_contacts
          : initialVisit.contact_name
          ? [
              {
                id: initialVisit.contact_id || 'primary',
                name: initialVisit.contact_name,
                email: initialVisit.contact_email || '',
                phone: initialVisit.contact_phone || '',
                tag: 'Primary',
              },
            ]
          : [],
        visit_date:
          mode === 'duplicate'
            ? new Date().toISOString().slice(0, 10)
            : String(initialVisit.visit_date || '').slice(0, 10),
        start_time: initialVisit.start_time ? String(initialVisit.start_time).slice(0, 5) : '10:00',
        end_time: initialVisit.end_time ? String(initialVisit.end_time).slice(0, 5) : '11:00',
        meeting_mode: initialVisit.meeting_mode || 'CUSTOMER_LOCATION',
        location_details: initialVisit.location_details || '',
        meeting_type: initialVisit.meeting_type || 'Account Review',
        title:
          mode === 'duplicate'
            ? `${initialVisit.title || initialVisit.purpose || ''} (Copy)`.trim()
            : initialVisit.title || '',
        purpose: initialVisit.purpose || initialVisit.title || '',
        agenda: initialVisit.agenda || '',
        participants: Array.isArray(initialVisit.participants)
          ? initialVisit.participants.map((p) => p.username || p)
          : [],
      });
      setCustomerQuery(initialVisit.customer_name || '');
      return;
    }

    // Check saved draft
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setForm((prev) => ({ ...prev, ...parsed }));
        setCustomerQuery(parsed.customerQuery || '');
        return;
      }
    } catch {
      // ignore storage errors
    }

    setForm({
      customer_id: '',
      contact_id: '',
      contact_name: '',
      contact_email: '',
      contact_phone: '',
      customer_contacts: [],
      visit_date: new Date().toISOString().slice(0, 10),
      start_time: '10:00',
      end_time: '11:00',
      meeting_mode: 'CUSTOMER_LOCATION',
      location_details: '',
      meeting_type: 'Account Review',
      title: '',
      purpose: '',
      agenda: '',
      participants: [],
    });
    setCustomerQuery('');
  }, [open, initialVisit, mode]);

  // Load contacts when customer changes
  useEffect(() => {
    if (!form.customer_id) {
      setCustomerContacts([]);
      return;
    }
    api
      .get(`/customer/${form.customer_id}`)
      .then((res) => {
        const cust = res.data?.customer;
        const list = [];
        if (cust?.first_name || cust?.last_name) {
          list.push({
            id: 'primary',
            tag: 'Primary',
            name: `${cust.first_name || ''} ${cust.last_name || ''}`.trim(),
            email: cust.primary_email || '',
            phone: cust.primary_phone_number || '',
          });
        }
        if (Array.isArray(cust?.other_contacts)) {
          cust.other_contacts.forEach((c, idx) => {
            const name = c.name || `${c.first_name || ''} ${c.last_name || ''}`.trim();
            if (name) {
              list.push({
                id: String(idx),
                tag: c.designation || 'Contact',
                name,
                email: c.email || '',
                phone: c.phone || c.mobile || '',
              });
            }
          });
        }
        setCustomerContacts(list);
      })
      .catch(() => setCustomerContacts([]));
  }, [form.customer_id]);

  const isContactSelected = (contact) =>
    form.customer_contacts.some(
      (c) =>
        (contact.id && c.id === contact.id) ||
        (c.name?.toLowerCase() === contact.name?.toLowerCase() &&
          (c.email || '') === (contact.email || ''))
    );

  const handleToggleContact = (contact) => {
    let matchedCustomerId = '';
    if (contact.companyName) {
      const target = contact.companyName.trim().toLowerCase();
      const match = allCustomers.find(
        (c) =>
          (c.company_name || '').trim().toLowerCase() === target ||
          (c.display_name || '').trim().toLowerCase() === target
      );
      if (match) matchedCustomerId = match.customer_id;
    }

    setForm((prev) => {
      const exists = prev.customer_contacts.some(
        (c) =>
          (contact.id && c.id === contact.id) ||
          (c.name?.toLowerCase() === contact.name?.toLowerCase() &&
            (c.email || '') === (contact.email || ''))
      );
      const nextContacts = exists
        ? prev.customer_contacts.filter(
            (c) =>
              !(
                (contact.id && c.id === contact.id) ||
                (c.name?.toLowerCase() === contact.name?.toLowerCase() &&
                  (c.email || '') === (contact.email || ''))
              )
          )
        : [
            ...prev.customer_contacts,
            {
              id: contact.id || `custom-${Date.now()}`,
              name: contact.name,
              email: contact.email || '',
              phone: contact.phone || '',
              tag: contact.tag || '',
            },
          ];
      const primary = nextContacts[0] || null;
      return {
        ...prev,
        customer_id: matchedCustomerId || prev.customer_id,
        customer_contacts: nextContacts,
        contact_id: primary?.id || '',
        contact_name: primary?.name || '',
        contact_email: primary?.email || '',
        contact_phone: primary?.phone || '',
      };
    });
  };

  const handleAddCustomContact = () => {
    const name = customContact.name.trim();
    const email = customContact.email.trim();
    const phone = customContact.phone.trim();
    if (!name && !email && !phone) {
      toast.error('Enter at least a contact name, email, or phone number');
      return;
    }
    const entry = {
      id: `custom-${Date.now()}`,
      name: name || email || phone,
      email,
      phone,
      tag: customContact.tag.trim() || 'Custom',
    };
    setForm((prev) => {
      const nextContacts = [...prev.customer_contacts, entry];
      const primary = nextContacts[0];
      return {
        ...prev,
        customer_contacts: nextContacts,
        contact_id: primary?.id || '',
        contact_name: primary?.name || '',
        contact_email: primary?.email || '',
        contact_phone: primary?.phone || '',
      };
    });
    setCustomContact({ name: '', email: '', phone: '', tag: '' });
    setShowCustomContact(false);
  };

  const handleRemoveContact = (idx) => {
    setForm((prev) => {
      const nextContacts = prev.customer_contacts.filter((_, i) => i !== idx);
      const primary = nextContacts[0] || null;
      return {
        ...prev,
        customer_contacts: nextContacts,
        contact_id: primary?.id || '',
        contact_name: primary?.name || '',
        contact_email: primary?.email || '',
        contact_phone: primary?.phone || '',
      };
    });
  };

  const selectedCustomer = useMemo(
    () => allCustomers.find((c) => String(c.customer_id) === String(form.customer_id)),
    [allCustomers, form.customer_id]
  );

  const selectedCustomerLabel = selectedCustomer
    ? selectedCustomer.display_name ||
      selectedCustomer.company_name ||
      `${selectedCustomer.first_name || ''} ${selectedCustomer.last_name || ''}`.trim() ||
      selectedCustomer.customer_id
    : initialVisit?.customer_name || '';

  // Auto-suggest customers matching query
  const suggestedCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    if (!q) return allCustomers.slice(0, 25);
    return allCustomers
      .filter((c) => {
        const label = `${c.display_name || ''} ${c.company_name || ''} ${c.first_name || ''} ${c.last_name || ''} ${c.primary_email || ''} ${c.customer_id || ''}`.toLowerCase();
        return label.includes(q);
      })
      .slice(0, 25);
  }, [allCustomers, customerQuery]);

  // Calendar conflict detection against existing visits
  const conflictingVisits = useMemo(() => {
    if (!form.visit_date || !form.start_time) return [];
    return existingVisits.filter((v) => {
      if (mode === 'edit' && initialVisit && v.id === initialVisit.id) return false;
      if (v.status === 'CANCELLED') return false;
      const vDate = String(v.visit_date || '').slice(0, 10);
      if (vDate !== form.visit_date) return false;
      const vStart = String(v.start_time || '').slice(0, 5);
      const vEnd = String(v.end_time || '').slice(0, 5) || vStart;
      const fStart = form.start_time;
      const fEnd = form.end_time || fStart;
      return fStart < vEnd && fEnd > vStart;
    });
  }, [existingVisits, form.visit_date, form.start_time, form.end_time, mode, initialVisit]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, customerQuery }));
      toast.success('Visit draft saved locally');
      onOpenChange(false);
    } catch {
      toast.error('Could not save draft');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customer_id) {
      toast.error('Please select a customer');
      return;
    }
    if (!form.purpose.trim() && !form.title.trim()) {
      toast.error('Please enter a visit purpose');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim() || form.purpose.trim(),
        purpose: form.purpose.trim() || form.title.trim(),
      };

      if (mode === 'edit' && initialVisit?.id) {
        await cvrService.updateVisit(initialVisit.id, payload);
        toast.success('Customer visit updated');
      } else {
        await cvrService.createVisit(payload);
        localStorage.removeItem(DRAFT_KEY);
        toast.success('Customer visit scheduled');
      }
      onOpenChange(false);
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer visit');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleParticipant = (username) => {
    setForm((prev) => ({
      ...prev,
      participants: prev.participants.includes(username)
        ? prev.participants.filter((u) => u !== username)
        : [...prev.participants, username],
    }));
  };

  const activeModeMeta = MODES.find((m) => m.value === form.meeting_mode) || MODES[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 w-full max-w-xl h-full max-h-screen rounded-none sm:rounded-l-2xl p-0 flex flex-col gap-0 border-l border-slate-200 bg-white shadow-2xl"
        aria-describedby={undefined}
      >
        <div className="px-6 pr-12 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              {mode === 'edit' ? 'Edit Customer Visit' : mode === 'duplicate' ? 'Duplicate Visit' : 'Schedule Customer Visit'}
            </DialogTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Fill in the visit details below or save as a draft for later.
            </p>
          </div>
          {onOpenFullPage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onOpenFullPage();
              }}
              className="h-8 text-xs rounded-lg gap-1 shrink-0"
            >
              Full page
              <ExternalLink className="w-3 h-3" />
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. Customer & Contact */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Customer & Contact
            </h3>
            <div>
              <label htmlFor="sched-customer-trigger" className="block text-xs font-medium text-slate-700 mb-1">
                Customer *
              </label>
              <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="sched-customer-trigger"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={customerOpen}
                    className="w-full h-9 justify-between px-3 text-sm font-normal bg-white border-slate-200 hover:bg-slate-50"
                  >
                    <span className={selectedCustomerLabel ? 'text-slate-900 font-medium truncate' : 'text-slate-400'}>
                      {selectedCustomerLabel || 'Search and select customer...'}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 z-[60]" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Type customer name, email, or ID..."
                      value={customerQuery}
                      onValueChange={setCustomerQuery}
                    />
                    <CommandList className="max-h-60">
                      <CommandEmpty>No matching customer or contact found.</CommandEmpty>
                      <CommandGroup heading="Customer Accounts">
                        {suggestedCustomers.map((c) => {
                          const label =
                            c.display_name ||
                            c.company_name ||
                            `${c.first_name || ''} ${c.last_name || ''}`.trim() ||
                            c.customer_id;
                          const isSelected = String(form.customer_id) === String(c.customer_id);
                          return (
                            <CommandItem
                              key={`cust-${c.customer_id}`}
                              value={`cust-${c.customer_id}`}
                              onSelect={() => {
                                setForm((p) => ({
                                  ...p,
                                  customer_id: c.customer_id,
                                  contact_id: '',
                                  contact_name: '',
                                  contact_email: '',
                                  contact_phone: '',
                                  customer_contacts: [],
                                }));
                                setCustomerOpen(false);
                              }}
                              className="flex items-center justify-between py-2"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-xs text-slate-900 truncate">{label}</div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {[c.primary_email, c.primary_phone_number].filter(Boolean).join(' · ') || c.customer_id}
                                </div>
                              </div>
                              <Check
                                className={cn(
                                  'h-4 w-4 text-blue-600 shrink-0',
                                  isSelected ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                      {customerContacts.length > 0 && (
                        <CommandGroup heading="Selected Customer Contacts">
                          {customerContacts.map((c) => (
                            <CommandItem
                              key={`cust-cnt-${c.id}`}
                              value={`cust-cnt-${c.id}`}
                              onSelect={() => handleToggleContact(c)}
                              className="flex items-center justify-between py-2"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-xs text-slate-900 truncate">
                                  {c.name} {c.tag ? <span className="text-slate-400">· {c.tag}</span> : null}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {[c.email, c.phone].filter(Boolean).join(' · ') || 'No email/phone'}
                                </div>
                              </div>
                              <Check
                                className={cn(
                                  'h-4 w-4 text-blue-600 shrink-0',
                                  isContactSelected(c) ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}
                      {directoryContacts.length > 0 && (
                        <CommandGroup heading="Directory Contacts">
                          {directoryContacts.map((c) => (
                            <CommandItem
                              key={`dir-cnt-${c.id}`}
                              value={`dir-cnt-${c.id}`}
                              onSelect={() => handleToggleContact(c)}
                              className="flex items-center justify-between py-2"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-xs text-slate-900 truncate">
                                  {c.name} {c.tag ? <span className="text-slate-400">· {c.tag}</span> : null}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {[c.email, c.phone].filter(Boolean).join(' · ') || 'No email/phone'}
                                </div>
                              </div>
                              <Check
                                className={cn(
                                  'h-4 w-4 text-blue-600 shrink-0',
                                  isContactSelected(c) ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {customerContacts.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-slate-500">
                  Quick-Pick Saved Contacts (Select Multiple)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {customerContacts.map((c) => {
                    const active = isContactSelected(c);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleToggleContact(c)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors',
                          active
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        )}
                      >
                        <User className="w-3 h-3" />
                        <span>{c.name}</span>
                        {c.tag && (
                          <span className={cn('text-[10px]', active ? 'text-blue-100' : 'text-slate-400')}>
                            · {c.tag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Customer Contacts List */}
            {form.customer_contacts.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-slate-500">
                  Selected Contacts ({form.customer_contacts.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {form.customer_contacts.map((c, idx) => (
                    <span
                      key={`${c.id || c.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900"
                    >
                      <span className="font-medium">{c.name}</span>
                      {c.email && <span className="text-blue-600/80 text-[11px]">({c.email})</span>}
                      <button
                        type="button"
                        aria-label={`Remove ${c.name}`}
                        onClick={() => handleRemoveContact(idx)}
                        className="p-0.5 rounded hover:bg-blue-200/60 text-blue-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Add Custom Contact */}
            <div className="pt-1">
              {!showCustomContact ? (
                <button
                  type="button"
                  onClick={() => setShowCustomContact(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add custom contact
                </button>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">New Custom Contact</span>
                    <button
                      type="button"
                      onClick={() => setShowCustomContact(false)}
                      className="text-slate-400 hover:text-slate-600"
                      aria-label="Close custom contact form"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={customContact.name}
                      onChange={(e) => setCustomContact((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Full name *"
                      className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="email"
                      value={customContact.email}
                      onChange={(e) => setCustomContact((p) => ({ ...p, email: e.target.value }))}
                      placeholder="Email"
                      className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="text"
                      value={customContact.phone}
                      onChange={(e) => setCustomContact((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="Phone"
                      className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customContact.tag}
                        onChange={(e) => setCustomContact((p) => ({ ...p, tag: e.target.value }))}
                        placeholder="Role / Tag"
                        className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddCustomContact}
                        className="h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. Date / Time + Conflict Warning */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              2. Date & Time
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="sched-date" className="block text-xs font-medium text-slate-700 mb-1">
                  <Calendar className="w-3 h-3 inline mr-1" />
                  Date *
                </label>
                <input
                  id="sched-date"
                  type="date"
                  required
                  value={form.visit_date}
                  onChange={(e) => setForm((p) => ({ ...p, visit_date: e.target.value }))}
                  className="w-full h-9 px-2.5 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label htmlFor="sched-start" className="block text-xs font-medium text-slate-700 mb-1">
                  <Clock className="w-3 h-3 inline mr-1" />
                  Start
                </label>
                <input
                  id="sched-start"
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                  className="w-full h-9 px-2.5 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label htmlFor="sched-end" className="block text-xs font-medium text-slate-700 mb-1">
                  End
                </label>
                <input
                  id="sched-end"
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                  className="w-full h-9 px-2.5 text-sm rounded-lg border border-slate-200"
                />
              </div>
            </div>

            {conflictingVisits.length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 flex items-start gap-2.5 text-xs text-amber-900"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Calendar conflict detected:</span> Overlaps with{' '}
                  {conflictingVisits
                    .map((v) => `${v.purpose || v.title} (${formatTime(v.start_time)})`)
                    .join(', ')}
                  .
                </div>
              </div>
            )}
          </section>

          {/* 3. Mode */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              3. Meeting Mode
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => {
                const Icon = m.Icon;
                const active = form.meeting_mode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, meeting_mode: m.value }))}
                    className={cn(
                      'p-2.5 rounded-lg border text-left transition-all flex items-center gap-2 text-xs font-medium',
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              aria-label="Location or meeting link"
              value={form.location_details}
              onChange={(e) => setForm((p) => ({ ...p, location_details: e.target.value }))}
              placeholder={activeModeMeta.placeholder}
              className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200"
            />
          </section>

          {/* 4. Purpose */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              4. Purpose
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="sched-purpose" className="block text-xs font-medium text-slate-700 mb-1">
                  Visit Purpose / Title *
                </label>
                <input
                  id="sched-purpose"
                  type="text"
                  required
                  value={form.purpose}
                  onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value, title: e.target.value }))}
                  placeholder="e.g., Project Kickoff, Q4 Renewal Review"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label htmlFor="sched-type" className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  id="sched-type"
                  value={form.meeting_type}
                  onChange={(e) => setForm((p) => ({ ...p, meeting_type: e.target.value }))}
                  className="w-full h-9 px-2.5 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  <option value="Account Review">Account Review</option>
                  <option value="Project Kickoff">Project Kickoff</option>
                  <option value="Initial Discovery">Initial Discovery</option>
                  <option value="Product Demo">Product Demo</option>
                  <option value="Renewal / Upsell">Renewal / Upsell</option>
                  <option value="Technical Support">Technical Support</option>
                  <option value="Executive Check-in">Executive Check-in</option>
                </select>
              </div>
            </div>
          </section>

          {/* 5. Attendees */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              5. Internal Attendees ({form.participants.length})
            </h3>
            <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-lg p-2 flex flex-wrap gap-1.5">
              {users.map((u) => {
                const selected = form.participants.includes(u.username);
                return (
                  <button
                    key={u.username}
                    type="button"
                    onClick={() => toggleParticipant(u.username)}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors',
                      selected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    )}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    {u.name || u.username}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6. Agenda */}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              6. Agenda
            </h3>
            <textarea
              rows={3}
              aria-label="Meeting agenda"
              value={form.agenda}
              onChange={(e) => setForm((p) => ({ ...p, agenda: e.target.value }))}
              placeholder="Outline key talking points and objectives..."
              className="w-full p-3 text-sm rounded-lg border border-slate-200"
            />
          </section>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 sticky bottom-0 bg-white pb-1">
            {mode !== 'edit' ? (
              <Button type="button" variant="outline" size="sm" onClick={handleSaveDraft} className="rounded-lg gap-1.5">
                <Save className="w-3.5 h-3.5" />
                Save as draft
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
              >
                {submitting ? 'Saving...' : mode === 'edit' ? 'Save changes' : 'Schedule Visit'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
