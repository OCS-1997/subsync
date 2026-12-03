import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import {
  CreditCard,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  RefreshCw,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';
import { toast } from '@/utils/toast';
import api from '@/lib/axiosInstance.js';
import Hamster from '@/components/animations/Hamster.jsx';
import GenericTable from '@/components/layouts/GenericTable.jsx';
import SearchFilterForm from '@/components/layouts/SearchFilterForm.jsx';
import Pagination from '@/components/layouts/Pagination.jsx';
import { PageHeader } from '@/components/ui/breadcrumb.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select.jsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog.jsx';

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatMoney(value) {
  const num = parseFloat(value || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getStatusBadge(status) {
  const s = (status || '').toLowerCase();
  if (s === 'captured') {
    return (
      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 font-semibold text-[11px]">
        Paid
      </Badge>
    );
  }
  if (s === 'failed') {
    return (
      <Badge variant="outline" className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800 font-semibold text-[11px]">
        Failed
      </Badge>
    );
  }
  if (s === 'refunded') {
    return (
      <Badge variant="outline" className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800 font-semibold text-[11px]">
        Refunded
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800 font-semibold text-[11px]">
      Pending
    </Badge>
  );
}

function formatSourceLabel(gateway, method) {
  const g = gateway === 'razorpay' ? 'Razorpay' : gateway === 'bank_transfer' ? 'Bank Transfer' : 'Offline';
  const m = method ? method.toUpperCase() : '';
  return m && m !== g.toUpperCase() ? `${g} (${m})` : g;
}

export default function PaymentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = location.pathname.split('/')[1] || '';

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    total_captured_amount: 0,
    captured_count: 0,
    failed_count: 0,
    pending_count: 0
  });

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [gatewayFilter, setGatewayFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const debounceTimeout = useRef(null);

  useEffect(() => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(debounceTimeout.current);
  }, [search]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/payments', {
        params: {
          search: debouncedSearch || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          gateway: gatewayFilter !== 'all' ? gatewayFilter : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          limit: 15
        }
      });

      if (res.data?.success) {
        setPayments(res.data.payments || []);
        setSummary(res.data.summary || {
          total_captured_amount: 0,
          captured_count: 0,
          failed_count: 0,
          pending_count: 0
        });
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalRecords(res.data.pagination?.total || 0);
      }
    } catch (err) {
      toast.error(err.normalizedMessage || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, gatewayFilter, startDate, endDate, page]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await api.get('/payments', {
        params: {
          search: debouncedSearch || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          gateway: gatewayFilter !== 'all' ? gatewayFilter : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page: 1,
          limit: 5000
        }
      });

      const rows = res.data?.payments || [];
      if (rows.length === 0) {
        toast.info('No payments found to export');
        return;
      }

      const csvData = rows.map((p) => ({
        'Date': formatDateTime(p.created_at),
        'Payment ID': p.payment_id,
        'Customer': p.customer_name || '',
        'Subscription ID': p.sub_id,
        'Domain / Service': p.domain_name || '',
        'Amount (INR)': parseFloat(p.amount || 0).toFixed(2),
        'Source': formatSourceLabel(p.gateway, p.payment_method),
        'Gateway Payment ID': p.gateway_payment_id || '',
        'Gateway Order ID': p.gateway_order_id || '',
        'Status': p.status === 'captured' ? 'Paid' : p.status,
        'Failure Reason': p.error_description || ''
      }));

      const csv = Papa.unparse(csvData);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      saveAs(blob, `payments_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success(`Exported ${rows.length} payment(s)`);
    } catch (err) {
      toast.error(err.normalizedMessage || 'Failed to export payments');
    } finally {
      setExporting(false);
    }
  };

  const headers = [
    { key: 'created_at', label: 'Date', align: 'left' },
    { key: 'customer_name', label: 'Customer', align: 'left' },
    { key: 'domain_name', label: 'Subscription', align: 'left' },
    { key: 'amount', label: 'Amount', align: 'right' },
    { key: 'gateway', label: 'Method', align: 'left' },
    { key: 'gateway_payment_id', label: 'Reference ID', align: 'left' },
    { key: 'status', label: 'Status', align: 'left' },
    { key: 'actions', label: 'Details', align: 'center' }
  ];

  const tableData = payments.map((row) => ({
    payment_id: row.payment_id,
    created_at: (
      <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap font-normal">
        {formatDateTime(row.created_at)}
      </span>
    ),
    customer_name: (
      <div className="min-w-[140px]">
        <div className="font-semibold text-slate-900 dark:text-white text-sm truncate max-w-[200px]">
          {row.customer_name || '—'}
        </div>
        {row.customer_email && (
          <div className="text-xs font-normal text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
            {row.customer_email}
          </div>
        )}
      </div>
    ),
    domain_name: (
      <button
        onClick={() => navigate(`/${username}/dashboard/subscriptions/${row.sub_id}`)}
        className="text-left group inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
      >
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 text-sm">
            {row.domain_name || row.sub_id}
          </div>
          <div className="text-[11px] font-mono font-normal text-slate-400">{row.sub_id}</div>
        </div>
        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </button>
    ),
    amount: (
      <span className="font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
        {formatMoney(row.amount)}
      </span>
    ),
    gateway: (
      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
        {formatSourceLabel(row.gateway, row.payment_method)}
      </span>
    ),
    gateway_payment_id: (
      <span className="font-mono font-normal text-xs text-slate-600 dark:text-slate-400">
        {row.gateway_payment_id || row.gateway_order_id || row.payment_id}
      </span>
    ),
    status: (
      <div className="flex flex-col gap-1">
        {getStatusBadge(row.status)}
        {row.status === 'failed' && row.error_code && (
          <span className="text-[10px] font-normal text-rose-500 truncate max-w-[140px]" title={row.error_description || row.error_code}>
            {row.error_code}
          </span>
        )}
      </div>
    ),
    actions: (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setSelectedPayment(row)}
        className="h-8 px-2.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
      >
        <Eye className="w-4 h-4 mr-1" />
        View
      </Button>
    )
  }));

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Payments"
        description="Track all online Razorpay and offline subscription payments."
        breadcrumbs={[
          { label: 'Dashboard', href: `/${username}/dashboard` },
          { label: 'Payments' }
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={fetchPayments}
              disabled={loading}
              className="border-slate-200 dark:border-slate-800"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              onClick={handleExportCsv}
              disabled={exporting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Collected</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {formatMoney(summary.total_captured_amount)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Paid Payments</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                {summary.captured_count}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Attempts</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                {summary.pending_count}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Failed Attempts</p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                {summary.failed_count}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Bar */}
      <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
            <div className="lg:col-span-2">
              <SearchFilterForm
                search={search}
                setSearch={setSearch}
                handleSearch={(e) => e.preventDefault()}
                placeholder="Search customer, domain, or payment ID..."
              />
            </div>

            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="captured">Paid</SelectItem>
                <SelectItem value="created">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>

            <Select value={gatewayFilter} onValueChange={(v) => { setGatewayFilter(v); setPage(1); }}>
              <SelectTrigger className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="razorpay">Razorpay</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="offline">Offline / Cash</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              title="From date"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
              className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              title="To date"
            />
          </div>
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20 flex justify-center items-center">
              <Hamster />
            </div>
          ) : payments.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CreditCard className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                No payments found
              </p>
              <p className="text-xs text-slate-400">
                Try adjusting your search or date filters.
              </p>
            </div>
          ) : (
            <>
              <GenericTable
                headers={headers}
                data={tableData}
                primaryKey="payment_id"
                cellPadding="px-5"
              />
              <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                <Pagination
                  currentPage={page}
                  setCurrentPage={setPage}
                  totalPages={totalPages}
                  totalRecords={totalRecords}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Payment Details Modal */}
      <Dialog open={Boolean(selectedPayment)} onOpenChange={(open) => !open && setSelectedPayment(null)}>
        <DialogContent className="max-w-lg bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              <span>Payment Details</span>
              {selectedPayment && getStatusBadge(selectedPayment.status)}
            </DialogTitle>
            <DialogDescription className="text-xs font-mono text-slate-500">
              {selectedPayment?.payment_id}
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-4 text-sm pt-2">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Amount</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(selectedPayment.amount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Method</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatSourceLabel(selectedPayment.gateway, selectedPayment.payment_method)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Customer</p>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {selectedPayment.customer_name || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Subscription</p>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {selectedPayment.domain_name || selectedPayment.sub_id}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Date & Time</span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium">
                    {formatDateTime(selectedPayment.created_at)}
                  </span>
                </div>
                {selectedPayment.gateway_order_id && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Order ID</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {selectedPayment.gateway_order_id}
                    </span>
                  </div>
                )}
                {selectedPayment.gateway_payment_id && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Reference / Razorpay ID</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200">
                      {selectedPayment.gateway_payment_id}
                    </span>
                  </div>
                )}
                {selectedPayment.metadata?.convenience_fee > 0 && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Convenience Fee Included</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatMoney(selectedPayment.metadata.convenience_fee)}
                    </span>
                  </div>
                )}
                {selectedPayment.metadata?.offline_notes && (
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Notes</span>
                    <span className="text-slate-800 dark:text-slate-200 text-right max-w-[260px]">
                      {selectedPayment.metadata.offline_notes}
                    </span>
                  </div>
                )}
              </div>

              {selectedPayment.status === 'failed' && (selectedPayment.error_code || selectedPayment.error_description) && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{selectedPayment.error_code || 'Payment Failed'}</p>
                    <p className="mt-0.5">{selectedPayment.error_description || 'Transaction was declined.'}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
