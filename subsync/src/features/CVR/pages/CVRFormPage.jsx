import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Building2,
  MapPin,
  Video,
  Search,
  Check,
  ChevronsUpDown,
  User,
  Calendar,
  Clock,
  Users,
  FileText,
  Sparkles,
  X,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/breadcrumb.jsx';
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
import { fetchCvrUsers } from '../cvrSlice';

const MEETING_TYPES = [
  'Account Review',
  'Initial Discovery',
  'Product Demo',
  'Technical Support',
  'Renewal / Upsell',
  'Executive Check-in',
  'Project Kickoff',
  'Other',
];

const MEETING_MODES = [
  {
    value: 'CUSTOMER_LOCATION',
    label: 'Customer Location',
    desc: 'On-site at client office',
    Icon: MapPin,
    locationLabel: 'Customer Site Address',
    locationPlaceholder: 'Enter client office address, floor, or landmark...',
  },
  {
    value: 'ONLINE',
    label: 'Online Meeting',
    desc: 'Video / virtual call',
    Icon: Video,
    locationLabel: 'Meeting Link / Platform',
    locationPlaceholder: 'Paste Google Meet, Teams, or Zoom link...',
  },
  {
    value: 'OCS_OFFICE',
    label: 'At OCS Office',
    desc: 'Client visits OCS',
    Icon: Building2,
    locationLabel: 'Conference Room / Floor',
    locationPlaceholder: 'e.g., OCS Boardroom, 2nd Floor...',
  },
];

const DURATION_PRESETS = [
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '1.5h', minutes: 90 },
  { label: '2h', minutes: 120 },
];

function addMinutesToTime(timeStr, minutesToAdd) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';
  const total = (h * 60 + m + minutesToAdd) % (24 * 60);
  const nh = String(Math.floor(total / 60)).padStart(2, '0');
  const nm = String(total % 60).padStart(2, '0');
  return `${nh}:${nm}`;
}

export default function CVRFormPage() {
  const navigate = useNavigate();
  const { username, id } = useParams();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const isEdit = Boolean(id);

  const cvrUsers = useSelector((state) => state.cvr.users);
  const [customers, setCustomers] = useState([]);
  const [customerContacts, setCustomerContacts] = useState([]);
  const [directoryContacts, setDirectoryContacts] = useState([]);
  const [entityOpen, setEntityOpen] = useState(false);
  const [entitySearch, setEntitySearch] = useState('');
  const [participantSearch, setParticipantSearch] = useState('');
  const [newPointDraft, setNewPointDraft] = useState('');
  const [customContact, setCustomContact] = useState({ name: '', email: '', phone: '', tag: '' });
  const [submitting, setSubmitting] = useState(false);
  const [loadingVisit, setLoadingVisit] = useState(isEdit);

  const [formData, setFormData] = useState({
    customer_id: '',
    contact_id: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    customer_contacts: [],
    title: '',
    meeting_type: 'Account Review',
    meeting_mode: 'CUSTOMER_LOCATION',
    location_details: '',
    purpose: '',
    visit_date: searchParams.get('date') || new Date().toISOString().slice(0, 10),
    start_time: '10:00',
    end_time: '11:00',
    status: 'SCHEDULED',
    agenda: '',
    expected_discussion_points: [],
    participants: [],
  });

  const basePath = `/${username}/dashboard/cvr`;

  useEffect(() => {
    dispatch(fetchCvrUsers());
    api
      .get('/all-customer-details')
      .then((res) => setCustomers(res.data?.customers || []))
      .catch((err) => console.error('Failed to load customers:', err));
  }, [dispatch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .get('/contacts', { params: { search: entitySearch.trim(), limit: 20, page: 1 } })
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
        .catch(() => {
          // Gracefully fall back to customerContacts if user lacks contacts.view permission
        });
    }, 200);
    return () => clearTimeout(timer);
  }, [entitySearch]);

  const loadCustomerContacts = async (customerId) => {
    if (!customerId) {
      setCustomerContacts([]);
      return;
    }
    try {
      const res = await api.get(`/customer/${customerId}`);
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
    } catch (err) {
      console.error('Failed to load customer contacts:', err);
    }
  };

  useEffect(() => {
    if (!isEdit) return;
    setLoadingVisit(true);
    cvrService
      .getVisitById(id)
      .then((res) => {
        const v = res.data;
        if (!v) return;
        setFormData({
          customer_id: v.customer_id || '',
          contact_id: v.contact_id || '',
          contact_name: v.contact_name || '',
          contact_email: v.contact_email || '',
          contact_phone: v.contact_phone || '',
          customer_contacts: Array.isArray(v.customer_contacts) ? v.customer_contacts : [],
          title: v.title || '',
          meeting_type: v.meeting_type || 'Account Review',
          meeting_mode: v.meeting_mode || 'CUSTOMER_LOCATION',
          location_details: v.location_details || '',
          purpose: v.purpose || '',
          visit_date: v.visit_date ? String(v.visit_date).slice(0, 10) : '',
          start_time: v.start_time ? String(v.start_time).slice(0, 5) : '',
          end_time: v.end_time ? String(v.end_time).slice(0, 5) : '',
          status: v.status || 'SCHEDULED',
          agenda: v.agenda || '',
          expected_discussion_points: Array.isArray(v.expected_discussion_points)
            ? v.expected_discussion_points
            : [],
          participants: Array.isArray(v.participants)
            ? v.participants.map((p) => ({ username: p.username, role: p.role || 'PARTICIPANT' }))
            : [],
        });
        if (v.customer_id) {
          loadCustomerContacts(v.customer_id);
        }
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Failed to load visit');
        navigate(basePath);
      })
      .finally(() => setLoadingVisit(false));
  }, [id, isEdit, navigate, basePath]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.customer_id === formData.customer_id),
    [customers, formData.customer_id]
  );

  const selectedCustomerLabel = selectedCustomer
    ? selectedCustomer.display_name ||
      selectedCustomer.company_name ||
      `${selectedCustomer.first_name || ''} ${selectedCustomer.last_name || ''}`.trim() ||
      selectedCustomer.customer_id
    : '';

  const activeModeMeta =
    MEETING_MODES.find((m) => m.value === formData.meeting_mode) || MEETING_MODES[0];

  const filteredUsers = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return cvrUsers;
    return cvrUsers.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.roleName || '').toLowerCase().includes(q)
    );
  }, [cvrUsers, participantSearch]);

  const filteredCustomers = useMemo(() => {
    const q = entitySearch.trim().toLowerCase();
    if (!q) return customers.slice(0, 30);
    return customers
      .filter((c) => {
        const label =
          c.display_name ||
          c.company_name ||
          `${c.first_name || ''} ${c.last_name || ''}`.trim() ||
          c.customer_id;
        return (
          label.toLowerCase().includes(q) ||
          (c.company_name || '').toLowerCase().includes(q) ||
          (c.primary_email || '').toLowerCase().includes(q) ||
          (c.primary_phone_number || '').toLowerCase().includes(q) ||
          (c.customer_id || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 30);
  }, [customers, entitySearch]);

  const handleCustomerChange = (customerId) => {
    setFormData((prev) => ({
      ...prev,
      customer_id: customerId,
      contact_id: '',
      contact_name: '',
      contact_email: '',
      contact_phone: '',
      customer_contacts: [],
    }));
    setEntityOpen(false);
    loadCustomerContacts(customerId);
  };

  const isContactSelected = (contact) =>
    formData.customer_contacts.some(
      (c) =>
        (contact.id && c.id === contact.id) ||
        (c.name?.toLowerCase() === contact.name?.toLowerCase() &&
          (c.email || '') === (contact.email || ''))
    );

  const handleToggleContact = (contact, closeDropdown = false) => {
    // If contact has a companyName and no customer is selected yet, try auto-matching customer
    let matchedCustomerId = '';
    if (contact.companyName) {
      const target = contact.companyName.trim().toLowerCase();
      const match = customers.find(
        (c) =>
          (c.company_name || '').trim().toLowerCase() === target ||
          (c.display_name || '').trim().toLowerCase() === target
      );
      if (match) matchedCustomerId = match.customer_id;
    }

    setFormData((prev) => {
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

    if (matchedCustomerId) {
      loadCustomerContacts(matchedCustomerId);
    }
    if (closeDropdown) {
      setEntityOpen(false);
    }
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
    setFormData((prev) => {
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
  };

  const handleRemoveSelectedContact = (idx) => {
    setFormData((prev) => {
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

  const toggleParticipant = (uname) => {
    setFormData((prev) => {
      const exists = prev.participants.some((p) => p.username === uname);
      return {
        ...prev,
        participants: exists
          ? prev.participants.filter((p) => p.username !== uname)
          : [...prev.participants, { username: uname, role: 'PARTICIPANT' }],
      };
    });
  };

  const handleAddPoint = () => {
    const trimmed = newPointDraft.trim();
    if (!trimmed) return;
    setFormData((prev) => ({
      ...prev,
      expected_discussion_points: [...prev.expected_discussion_points, trimmed],
    }));
    setNewPointDraft('');
  };

  const handlePointChange = (idx, value) => {
    setFormData((prev) => {
      const updated = [...prev.expected_discussion_points];
      updated[idx] = value;
      return { ...prev, expected_discussion_points: updated };
    });
  };

  const removePoint = (idx) => {
    setFormData((prev) => ({
      ...prev,
      expected_discussion_points: prev.expected_discussion_points.filter((_, i) => i !== idx),
    }));
  };

  const handleDurationPreset = (minutes) => {
    const base = formData.start_time || '10:00';
    setFormData((prev) => ({
      ...prev,
      start_time: base,
      end_time: addMinutesToTime(base, minutes),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customer_id || !formData.title.trim() || !formData.visit_date) {
      toast.error('Please select a customer, enter a meeting title, and pick a date.');
      return;
    }

    setSubmitting(true);
    try {
      const pendingDraft = newPointDraft.trim();
      const allPoints = [
        ...formData.expected_discussion_points.map((p) => p.trim()).filter(Boolean),
        ...(pendingDraft ? [pendingDraft] : []),
      ];

      const draftContactName = customContact.name.trim();
      const draftContactEmail = customContact.email.trim();
      const draftContactPhone = customContact.phone.trim();
      const allContacts = [...formData.customer_contacts];
      if (draftContactName || draftContactEmail || draftContactPhone) {
        allContacts.push({
          id: `custom-${Date.now()}`,
          name: draftContactName || draftContactEmail || draftContactPhone,
          email: draftContactEmail,
          phone: draftContactPhone,
          tag: customContact.tag.trim() || 'Custom',
        });
      }
      const primary = allContacts[0] || null;

      const payload = {
        ...formData,
        customer_contacts: allContacts,
        contact_id: primary?.id || formData.contact_id || '',
        contact_name: primary?.name || formData.contact_name || '',
        contact_email: primary?.email || formData.contact_email || '',
        contact_phone: primary?.phone || formData.contact_phone || '',
        expected_discussion_points: allPoints,
      };

      if (isEdit) {
        await cvrService.updateVisit(id, payload);
        toast.success('Customer visit updated');
        navigate(`${basePath}/${id}`);
      } else {
        const res = await cvrService.createVisit(payload);
        toast.success('Customer visit scheduled');
        navigate(`${basePath}/${res.data.id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer visit');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingVisit) {
    return (
      <div className="w-full px-6 py-12 text-center text-sm text-slate-500">
        Loading visit details...
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-6">
      <PageHeader
        title={isEdit ? 'Edit Customer Visit' : 'Schedule Customer Visit'}
        description="Plan visit logistics, select customer contacts, and prepare the meeting agenda and internal participants."
        breadcrumbItems={[
          { label: 'Customer Visits (CVR)', href: basePath },
          { label: isEdit ? 'Edit Visit' : 'Schedule Visit' },
        ]}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(basePath)}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Visits
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7 cols): Customer, Contact, Schedule & Mode */}
          <div className="xl:col-span-7 space-y-6">
            {/* Customer & Contact Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Customer & Contact Person
                    </h2>
                    <p className="text-xs text-slate-500">
                      Search your CRM accounts and pick the primary contact for this visit.
                    </p>
                  </div>
                </div>
              </div>

              {/* Unified Searchable Customer & Contact Combobox */}
              <div>
                <label
                  htmlFor="cvr-entity-trigger"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Customer Account or Contact Person <span aria-hidden="true" className="text-rose-500">*</span>
                </label>
                <Popover open={entityOpen} onOpenChange={setEntityOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      id="cvr-entity-trigger"
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={entityOpen}
                      className="w-full justify-between h-11 px-3.5 text-sm font-normal bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900"
                    >
                      <span className={selectedCustomerLabel || formData.contact_name ? 'text-slate-900 dark:text-slate-100 font-medium truncate' : 'text-slate-400'}>
                        {selectedCustomerLabel
                          ? `${selectedCustomerLabel}${formData.contact_name ? ` · ${formData.contact_name}` : ''}`
                          : formData.contact_name || 'Search by customer company, contact name, email, or phone...'}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Type customer name, contact person, email, or phone..."
                        value={entitySearch}
                        onValueChange={setEntitySearch}
                      />
                      <CommandList className="max-h-72">
                        <CommandEmpty>No matching customer or contact found.</CommandEmpty>
                        {filteredCustomers.length > 0 && (
                          <CommandGroup heading="Customer Accounts">
                            {filteredCustomers.map((c) => {
                              const label =
                                c.display_name ||
                                c.company_name ||
                                `${c.first_name || ''} ${c.last_name || ''}`.trim() ||
                                c.customer_id;
                              const isSelected = formData.customer_id === c.customer_id;
                              return (
                                <CommandItem
                                  key={`cust-acc-${c.customer_id}`}
                                  value={`cust-acc-${c.customer_id}`}
                                  onSelect={() => handleCustomerChange(c.customer_id)}
                                  className="flex items-center justify-between py-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-medium text-sm truncate">{label}</div>
                                    <div className="text-xs text-slate-500 truncate">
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
                        )}
                        {customerContacts.length > 0 && (
                          <CommandGroup heading="Selected Customer Contacts">
                            {customerContacts
                              .filter((c) => {
                                const q = entitySearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  c.name.toLowerCase().includes(q) ||
                                  (c.email || '').toLowerCase().includes(q) ||
                                  (c.phone || '').toLowerCase().includes(q)
                                );
                              })
                              .map((c) => (
                                <CommandItem
                                  key={`cust-cnt-${c.id}`}
                                  value={`cust-cnt-${c.id}`}
                                  onSelect={() => handleToggleContact(c, false)}
                                  className="flex items-center justify-between py-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-medium text-sm truncate">
                                      {c.name} {c.tag ? <span className="text-xs text-slate-400">· {c.tag}</span> : null}
                                    </div>
                                    <div className="text-xs text-slate-500 truncate">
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
                          <CommandGroup heading="Contact Persons (Directory)">
                            {directoryContacts.map((c) => (
                              <CommandItem
                                key={`dir-cnt-${c.id}`}
                                value={`dir-cnt-${c.id}`}
                                onSelect={() => handleToggleContact(c, false)}
                                className="flex items-center justify-between py-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium text-sm truncate">
                                    {c.name} {c.tag ? <span className="text-xs text-slate-400">· {c.tag}</span> : null}
                                  </div>
                                  <div className="text-xs text-slate-500 truncate">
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

              {/* Quick-select Saved Contacts (Multi-select) */}
              {customerContacts.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Quick-Pick Saved Contacts (Select Multiple)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {customerContacts.map((c) => {
                      const active = isContactSelected(c);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleToggleContact(c, false)}
                          className={cn(
                            'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all',
                            active
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                          )}
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>{c.name}</span>
                          {c.tag && (
                            <span
                              className={cn(
                                'px-1.5 py-0.2 rounded text-[10px]',
                                active ? 'bg-blue-500/50 text-white' : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500'
                              )}
                            >
                              {c.tag}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Customer Contacts List */}
              {formData.customer_contacts.length > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Selected Customer Contacts ({formData.customer_contacts.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {formData.customer_contacts.map((c, idx) => (
                      <div
                        key={`${c.id || c.name}-${idx}`}
                        className="flex items-start justify-between gap-2 p-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                              {c.name}
                            </span>
                            {c.tag && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                                {c.tag}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {[c.email, c.phone].filter(Boolean).join(' · ') || 'No email/phone'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSelectedContact(idx)}
                          aria-label={`Remove ${c.name}`}
                          className="p-1 text-slate-400 hover:text-rose-500 transition shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Custom / Additional Contact Person */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Add Another / Custom Contact Person
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4">
                    <label htmlFor="cvr-contact-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Contact Name
                    </label>
                    <input
                      id="cvr-contact-name"
                      type="text"
                      value={customContact.name}
                      onChange={(e) => setCustomContact((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g., Rajesh Kumar"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="cvr-contact-email" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Email
                    </label>
                    <input
                      id="cvr-contact-email"
                      type="email"
                      value={customContact.email}
                      onChange={(e) => setCustomContact((p) => ({ ...p, email: e.target.value }))}
                      placeholder="name@company.com"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="cvr-contact-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Phone
                    </label>
                    <input
                      id="cvr-contact-phone"
                      type="tel"
                      value={customContact.phone}
                      onChange={(e) => setCustomContact((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddCustomContact}
                      className="w-full h-9 rounded-xl text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* Visit Schedule & Mode Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.05 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Visit Logistics & Schedule
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define the meeting topic, interaction mode, and time slot.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="cvr-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Meeting Title <span aria-hidden="true" className="text-rose-500">*</span>
                </label>
                <input
                  id="cvr-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Q4 Account Review & Cloud Renewal Discussion"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Meeting Type Pill Selector */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Meeting Type
                </span>
                <div className="flex flex-wrap gap-2">
                  {MEETING_TYPES.map((type) => {
                    const active = formData.meeting_type === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, meeting_type: type }))}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-500 ring-1 ring-blue-500/30'
                            : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        )}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Meeting Mode Cards */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Meeting Mode
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {MEETING_MODES.map(({ value, label, desc, Icon }) => {
                    const active = formData.meeting_mode === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, meeting_mode: value }))}
                        className={cn(
                          'text-left p-3.5 rounded-xl border transition-all flex items-start gap-3',
                          active
                            ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-600 ring-1 ring-blue-600/30'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        )}
                      >
                        <div
                          className={cn(
                            'p-2 rounded-lg shrink-0',
                            active
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="cvr-location" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {activeModeMeta.locationLabel}
                </label>
                <input
                  id="cvr-location"
                  type="text"
                  value={formData.location_details}
                  onChange={(e) => setFormData((p) => ({ ...p, location_details: e.target.value }))}
                  placeholder={activeModeMeta.locationPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Date, Time & Duration Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                <div className="sm:col-span-4">
                  <label htmlFor="cvr-date" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Visit Date <span aria-hidden="true" className="text-rose-500">*</span>
                  </label>
                  <input
                    id="cvr-date"
                    type="date"
                    required
                    value={formData.visit_date}
                    onChange={(e) => setFormData((p) => ({ ...p, visit_date: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="cvr-start-time" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Start Time
                  </label>
                  <input
                    id="cvr-start-time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData((p) => ({ ...p, start_time: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="cvr-end-time" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    End Time
                  </label>
                  <input
                    id="cvr-end-time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData((p) => ({ ...p, end_time: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-1 pb-0.5">
                  {DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleDurationPreset(preset.minutes)}
                      className="flex-1 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-400 text-slate-700 dark:text-slate-300 transition"
                      title={`Set duration to ${preset.label}`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {isEdit && (
                <div>
                  <label htmlFor="cvr-status" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Visit Status
                  </label>
                  <select
                    id="cvr-status"
                    value={formData.status}
                    onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                    className="w-full sm:w-64 px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="RESCHEDULED">Rescheduled</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="cvr-purpose" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Purpose of Visit
                </label>
                <textarea
                  id="cvr-purpose"
                  rows={2}
                  value={formData.purpose}
                  onChange={(e) => setFormData((p) => ({ ...p, purpose: e.target.value }))}
                  placeholder="What is the primary goal or expected outcome of this interaction?"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </motion.section>
          </div>

          {/* RIGHT COLUMN (5 cols): Live Brief, Agenda & Discussion Points, Participants */}
          <div className="xl:col-span-5 space-y-6">
            {/* Live Visit Brief Summary */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.08 }}
              className="rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/30 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  Visit Brief Preview
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium">
                  {formData.meeting_type}
                </span>
              </div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {formData.title.trim() || 'Untitled Customer Visit'}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5 truncate">
                  <Building2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="truncate">{selectedCustomerLabel || 'No customer selected'}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <activeModeMeta.Icon className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="truncate">{activeModeMeta.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>{formData.visit_date || 'Date not set'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>
                    {formData.start_time || '--:--'}
                    {formData.end_time ? ` – ${formData.end_time}` : ''}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Meeting Preparation Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.1 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Meeting Preparation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Set the agenda and key talking points before the meeting.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="cvr-agenda" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Meeting Agenda
                </label>
                <textarea
                  id="cvr-agenda"
                  rows={3}
                  value={formData.agenda}
                  onChange={(e) => setFormData((p) => ({ ...p, agenda: e.target.value }))}
                  placeholder="Outline the structured agenda for the customer meeting..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Expected Discussion Points */}
              <div className="space-y-2.5">
                <label htmlFor="cvr-point-draft" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Expected Discussion Points ({formData.expected_discussion_points.length})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="cvr-point-draft"
                    type="text"
                    value={newPointDraft}
                    onChange={(e) => setNewPointDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleAddPoint();
                      }
                    }}
                    placeholder="Type a discussion point and press Enter..."
                    className="flex-1 px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddPoint}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {formData.expected_discussion_points.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {formData.expected_discussion_points.map((pt, idx) => (
                      <li key={idx} className="flex items-center gap-2 group">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={pt}
                          onChange={(e) => handlePointChange(idx, e.target.value)}
                          aria-label={`Discussion point ${idx + 1}`}
                          className="flex-1 px-2.5 py-1.5 text-sm rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-500 bg-slate-50/70 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Remove discussion point"
                          onClick={() => removePoint(idx)}
                          className="p-1 text-slate-400 hover:text-rose-500 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.section>

            {/* Internal Participants Card */}
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.12 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Internal Participants ({formData.participants.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Invited teammates receive an email notification automatically.
                    </p>
                  </div>
                </div>
              </div>

              {/* Selected Participant Chips */}
              {formData.participants.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {formData.participants.map((p) => {
                    const userObj = cvrUsers.find((u) => u.username === p.username);
                    return (
                      <span
                        key={p.username}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                      >
                        {userObj?.name || p.username}
                        <button
                          type="button"
                          onClick={() => toggleParticipant(p.username)}
                          aria-label={`Remove ${userObj?.name || p.username}`}
                          className="hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Search Team Members */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  placeholder="Filter team members by name or role..."
                  aria-label="Filter team members"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                {filteredUsers.length === 0 ? (
                  <div className="col-span-full py-4 text-center text-xs text-slate-500">
                    {cvrUsers.length === 0
                      ? 'No team members loaded. Please ensure the backend server is restarted and you are logged in.'
                      : 'No team members match your filter.'}
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const checked = formData.participants.some((p) => p.username === u.username);
                    return (
                      <label
                        key={u.username}
                        className={cn(
                          'flex items-center gap-2.5 px-3 py-2 rounded-xl border text-sm cursor-pointer transition-colors',
                          checked
                            ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 text-slate-900 dark:text-slate-100'
                            : 'bg-white dark:bg-slate-950 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleParticipant(u.username)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-xs truncate">{u.name || u.username}</div>
                          {u.roleName && (
                            <div className="text-[11px] text-slate-400 truncate">{u.roleName}</div>
                          )}
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </motion.section>
          </div>
        </div>

        {/* Sticky Action Bar */}
        <div className="sticky bottom-3 z-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3.5 shadow-lg flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 hidden sm:block">
            {selectedCustomerLabel
              ? `Scheduling for ${selectedCustomerLabel} on ${formData.visit_date || '—'}`
              : 'Select a customer account and meeting title to schedule.'}
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <Button type="button" variant="outline" onClick={() => navigate(basePath)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm px-5"
              disabled={submitting}
            >
              <Save className="w-4 h-4 mr-1.5" />
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Schedule Visit'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
