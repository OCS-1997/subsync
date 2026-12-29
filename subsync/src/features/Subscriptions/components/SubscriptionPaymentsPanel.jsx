import { useState, useEffect } from "react";
import { CheckCircle2, Clock, AlertCircle, Download, Banknote } from "lucide-react";
import { toast } from "@/utils/toast";
import api from "@/lib/axiosInstance.js";
import Hamster from "@/components/animations/Hamster.jsx";
import Pagination from "@/components/layouts/Pagination.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Checkbox } from "@/components/ui/checkbox.jsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select.jsx";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatMoney(value) {
  return `₹${parseFloat(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function BillingCyclesTab({ subscription }) {
  const [loading, setLoading] = useState(true);
  const [cycles, setCycles] = useState([]);
  const [downloadingId, setDownloadingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const fetchCycles = async () => {
    if (!subscription?.sub_id) return;
    try {
      setLoading(true);
      const res = await api.get(`/subscriptions/${subscription.sub_id}/cycles`);
      setCycles(res.data?.cycles || []);
      setCurrentPage(1);
    } catch (e) {
      toast.error(e.normalizedMessage || "Failed to load billing cycles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCycles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscription?.sub_id, subscription?.end_date, subscription?.payment_status]);

  const handleDownloadReceipt = async (cycle) => {
    try {
      setDownloadingId(cycle.cycle_id);
      const paidAmount = cycle.paid_amount || cycle.total_amount || subscription.total;
      const baseAmount = parseFloat(subscription.total || 0);
      const fee = Math.max(0, Math.round((parseFloat(paidAmount) - baseAmount) * 100) / 100);
      const { downloadPaymentReceiptPdf } = await import("@/features/Payment/receiptPdf.js");

      await downloadPaymentReceiptPdf({
        company: {
          name: "Online Consultancy Services",
          support_email: "support@ocsindia.net",
          logo_url: "/logo.png"
        },
        customer: {
          display_name: subscription.customer_name || "Customer"
        },
        subscription,
        items: subscription.items || [],
        paymentSuccess: {
          payment_id: cycle.gateway_payment_id || cycle.linked_payment_id || cycle.payment_id || "Paid",
          paid_at: cycle.paid_at,
          payment_method: cycle.payment_method || cycle.gateway || "Payment",
          new_end_date: cycle.end_date
        },
        amount: paidAmount,
        convenienceFee: fee,
        convenienceFeePercent: cycle.payment_metadata?.fee_percent || 2.36
      });
      toast.success("Receipt PDF downloaded");
    } catch (err) {
      toast.error("Failed to generate receipt PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center items-center">
        <Hamster />
      </div>
    );
  }

  if (cycles.length === 0) {
    return (
      <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl">
        <CardContent className="py-14 text-center space-y-2">
          <Clock className="w-9 h-9 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            No billing cycles recorded yet
          </p>
          <p className="text-xs text-slate-400">
            Cycles are created automatically when a payment link is opened or an offline payment is recorded.
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalPages = Math.max(1, Math.ceil(cycles.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCycles = cycles.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 px-1">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, cycles.length)} of {cycles.length} billing {cycles.length === 1 ? "cycle" : "cycles"}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Rows:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => {
              setPageSize(parseInt(val, 10));
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-[68px] rounded-xl text-xs bg-white dark:bg-slate-900">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {paginatedCycles.map((cycle) => {
        const isPaid = cycle.status === "paid";
        const isOverdue = cycle.status === "overdue" || cycle.status === "failed";

        return (
          <Card
            key={cycle.cycle_id}
            className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm"
          >
            <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Cycle #{cycle.cycle_number}
                  </span>
                  {isPaid ? (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 text-[11px]">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Paid
                    </Badge>
                  ) : isOverdue ? (
                    <Badge variant="outline" className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800 text-[11px]">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Overdue
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800 text-[11px]">
                      <Clock className="w-3 h-3 mr-1" />
                      Pending
                    </Badge>
                  )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Period: {formatDate(cycle.start_date)} → {formatDate(cycle.end_date)}</span>
                  <span>Due: {formatDate(cycle.due_date)}</span>
                  {cycle.paid_at && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Paid on {formatDate(cycle.paid_at)}
                    </span>
                  )}
                </div>

                {(cycle.gateway_payment_id || cycle.linked_payment_id) && (
                  <div className="text-[11px] font-mono text-slate-400">
                    Ref: {cycle.gateway_payment_id || cycle.linked_payment_id}
                    {cycle.payment_method && ` • ${cycle.payment_method.toUpperCase()}`}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                <div className="text-left sm:text-right">
                  <span className="text-[11px] text-slate-400 block">Amount</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(cycle.paid_amount || cycle.total_amount)}
                  </span>
                </div>

                {isPaid && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDownloadReceipt(cycle)}
                    disabled={downloadingId === cycle.cycle_id}
                    className="border-slate-200 dark:border-slate-700"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    {downloadingId === cycle.cycle_id ? "Saving..." : "Receipt"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Pagination
        currentPage={safePage}
        setCurrentPage={setCurrentPage}
        totalPages={totalPages}
        totalRecords={cycles.length}
      />
    </div>
  );
}

export function RecordOfflinePaymentModal({ isOpen, onClose, subscription, onSuccess }) {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("neft");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && subscription) {
      setAmount(String(parseFloat(subscription.total || 0).toFixed(2)));
      setPaymentMethod("neft");
      setReferenceNumber("");
      setPaidAt(new Date().toISOString().slice(0, 10));
      setNotes("");
      setSendEmail(true);
    }
  }, [isOpen, subscription]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subscription?.sub_id) return;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    try {
      setSubmitting(true);
      const gateway = paymentMethod === "cash" || paymentMethod === "cheque" ? "offline" : "bank_transfer";
      const res = await api.post(`/subscriptions/${subscription.sub_id}/offline-payment`, {
        amount: parsedAmount,
        gateway,
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim(),
        paid_at: paidAt || undefined,
        notes: notes.trim(),
        send_email: sendEmail
      });

      if (res.data?.success) {
        toast.success("Offline payment recorded and subscription renewed");
        onSuccess?.();
        onClose();
      }
    } catch (err) {
      toast.error(err.normalizedMessage || "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Record Offline Payment
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Record a bank transfer, UPI, cash, or cheque payment for{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {subscription?.domain_name || subscription?.sub_id}
            </span>
            . This will mark the cycle paid and extend the subscription.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Amount (INR)</Label>
              <Input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Payment Mode</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="neft">NEFT / RTGS</SelectItem>
                  <SelectItem value="imps">IMPS</SelectItem>
                  <SelectItem value="upi_direct">Direct UPI</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Reference / UTR Number</Label>
              <Input
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. UTR123456789"
                className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Payment Date</Label>
              <Input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Notes (Optional)</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any remarks about this payment..."
              className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
            />
          </div>

          <div className="flex items-center space-x-2 pt-1">
            <Checkbox
              id="offline-send-email"
              checked={sendEmail}
              onCheckedChange={(checked) => setSendEmail(Boolean(checked))}
            />
            <Label htmlFor="offline-send-email" className="text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              Send renewal confirmation email to customer
            </Label>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700 text-white">
              {submitting ? "Saving..." : "Save & Renew"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
