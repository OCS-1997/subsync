/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const STATUS_LABELS = {
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  RESCHEDULED: 'Rescheduled',
  CANCELLED: 'Cancelled',
};

const MODE_LABELS = {
  CUSTOMER_LOCATION: 'Customer Location',
  ONLINE: 'Online Meeting',
  OCS_OFFICE: 'At OCS Office',
};

export default function CvrFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  modeFilter,
  onModeChange,
  hostFilter,
  onHostChange,
  customerFilter,
  onCustomerChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  users = [],
  customers = [],
  onClearAll,
}) {
  const [localSearch, setLocalSearch] = useState(search);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        onSearchChange(localSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  const activeChips = [];
  if (search) {
    activeChips.push({
      key: 'search',
      label: `Search: "${search}"`,
      onRemove: () => {
        setLocalSearch('');
        onSearchChange('');
      },
    });
  }
  if (statusFilter) {
    activeChips.push({
      key: 'status',
      label: `Status: ${STATUS_LABELS[statusFilter] || statusFilter}`,
      onRemove: () => onStatusChange(''),
    });
  }
  if (modeFilter) {
    activeChips.push({
      key: 'mode',
      label: `Mode: ${MODE_LABELS[modeFilter] || modeFilter}`,
      onRemove: () => onModeChange(''),
    });
  }
  if (hostFilter) {
    const hostUser = users.find((u) => u.username === hostFilter);
    activeChips.push({
      key: 'host',
      label: `Host: ${hostUser?.name || hostFilter}`,
      onRemove: () => onHostChange(''),
    });
  }
  if (customerFilter) {
    const cust = customers.find((c) => String(c.customer_id) === String(customerFilter));
    const custLabel = cust?.display_name || cust?.company_name || customerFilter;
    activeChips.push({
      key: 'customer',
      label: `Customer: ${custLabel}`,
      onRemove: () => onCustomerChange(''),
    });
  }
  if (startDate || endDate) {
    activeChips.push({
      key: 'dateRange',
      label: `Date: ${startDate || '…'} to ${endDate || '…'}`,
      onRemove: () => {
        onStartDateChange('');
        onEndDateChange('');
      },
    });
  }

  const secondaryFilterCount = [hostFilter, customerFilter, startDate || endDate].filter(Boolean).length;

  const selectCls =
    'h-9 px-3 text-[13px] rounded-lg border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors';

  const renderSecondaryFilters = () => (
    <div className="space-y-3.5">
      <div className="space-y-1">
        <label htmlFor="cvr-host-filter" className="block text-xs font-medium text-slate-600">
          Host
        </label>
        <select
          id="cvr-host-filter"
          value={hostFilter}
          onChange={(e) => onHostChange(e.target.value)}
          className={cn(selectCls, 'w-full')}
        >
          <option value="">All Hosts</option>
          {users.map((u) => (
            <option key={u.username} value={u.username}>
              {u.name || u.username}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="cvr-customer-filter" className="block text-xs font-medium text-slate-600">
          Customer
        </label>
        <select
          id="cvr-customer-filter"
          value={customerFilter}
          onChange={(e) => onCustomerChange(e.target.value)}
          className={cn(selectCls, 'w-full')}
        >
          <option value="">All Customers</option>
          {customers.map((c) => (
            <option key={c.customer_id} value={c.customer_id}>
              {c.display_name ||
                c.company_name ||
                `${c.first_name || ''} ${c.last_name || ''}`.trim() ||
                c.customer_id}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <span className="block text-xs font-medium text-slate-600">Date Range</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="From date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            className={cn(selectCls, 'w-full px-2.5')}
          />
          <input
            type="date"
            aria-label="To date"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            className={cn(selectCls, 'w-full px-2.5')}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Clean Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="cvr-search"
            type="search"
            aria-label="Search visits"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search purpose, customer, code, or contact..."
            className="w-full h-9 pl-9 pr-8 text-[13px] rounded-lg border border-slate-200/90 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
          />
          {localSearch && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setLocalSearch('');
                onSearchChange('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Desktop Primary Filters + More Filters Popover */}
        <div className="hidden md:flex items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className={cn(selectCls, 'w-[140px]')}
          >
            <option value="">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            aria-label="Filter by meeting mode"
            value={modeFilter}
            onChange={(e) => onModeChange(e.target.value)}
            className={cn(selectCls, 'w-[152px]')}
          >
            <option value="">All Modes</option>
            <option value="CUSTOMER_LOCATION">Customer Location</option>
            <option value="ONLINE">Online Meeting</option>
            <option value="OCS_OFFICE">At OCS Office</option>
          </select>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  'h-9 rounded-lg border-slate-200/90 bg-white text-slate-700 gap-1.5 font-normal',
                  secondaryFilterCount > 0 && 'border-blue-300 bg-blue-50/50 text-blue-700'
                )}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {secondaryFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-blue-600 text-white leading-none">
                    {secondaryFilterCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-4 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  More Filters
                </span>
                {secondaryFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onHostChange('');
                      onCustomerChange('');
                      onStartDateChange('');
                      onEndDateChange('');
                    }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              {renderSecondaryFilters()}
            </PopoverContent>
          </Popover>
        </div>

        {/* Mobile Bottom Sheet Trigger */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setMobileFiltersOpen(true)}
          className="md:hidden h-9 rounded-lg border-slate-200 bg-white text-slate-700 gap-1.5"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filters
          {activeChips.length > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-blue-600 text-white">
              {activeChips.length}
            </span>
          )}
        </Button>
      </div>

      {/* Removable Filter Chips + Clear All */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={chip.onRemove}
                className="p-0.5 rounded-full hover:bg-slate-200 text-slate-500"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => {
              setLocalSearch('');
              onClearAll();
            }}
            className="text-xs font-medium text-slate-500 hover:text-blue-600 px-1.5 py-0.5"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet */}
      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent className="sm:max-w-md top-auto bottom-0 translate-y-0 rounded-t-2xl rounded-b-none p-5 max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-slate-900">
              Filter Visits
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4 space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="m-cvr-status" className="block text-xs font-medium text-slate-600">
                Status
              </label>
              <select
                id="m-cvr-status"
                value={statusFilter}
                onChange={(e) => onStatusChange(e.target.value)}
                className={cn(selectCls, 'w-full h-10')}
              >
                <option value="">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="RESCHEDULED">Rescheduled</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="m-cvr-mode" className="block text-xs font-medium text-slate-600">
                Meeting Mode
              </label>
              <select
                id="m-cvr-mode"
                value={modeFilter}
                onChange={(e) => onModeChange(e.target.value)}
                className={cn(selectCls, 'w-full h-10')}
              >
                <option value="">All Modes</option>
                <option value="CUSTOMER_LOCATION">Customer Location</option>
                <option value="ONLINE">Online Meeting</option>
                <option value="OCS_OFFICE">At OCS Office</option>
              </select>
            </div>
            {renderSecondaryFilters()}
          </div>
          <div className="mt-6 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setLocalSearch('');
                onClearAll();
                setMobileFiltersOpen(false);
              }}
            >
              Clear all
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show results
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
