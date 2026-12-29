import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, Edit, Trash2, RefreshCw, Link2, MessageCircle, Banknote, History, FileText, Mail, MoreHorizontal } from "lucide-react";
import { toast } from '@/utils/toast';

import api from "@/lib/axiosInstance.js";
import Hamster from "@/components/animations/Hamster.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog.jsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.jsx";
import { usePermissions } from "@/context/PermissionsContext.jsx";
import { PERMISSIONS } from "@/constants/permissions.js";
import RenewSubscriptionModal from "@/features/Dashboard/components/RenewSubscriptionModal.jsx";
import { BillingCyclesTab, RecordOfflinePaymentModal } from "../components/SubscriptionPaymentsPanel.jsx";
import EntityEmailHistory from "@/features/Settings/components/EntityEmailHistory.jsx";

import ViewSubscription from "./ViewSubscription.jsx";

export default function ViewSubscriptionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission } = usePermissions();

  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState(null);
  const [activeTab, setActiveTab] = useState("details");
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmValue, setDeleteConfirmValue] = useState("");

  const username = location.pathname.split("/")[1] || "";

  const fetchSubscription = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await api.get(`/subscriptions/${id}`);
      setSubscription(res.data.subscription || null);
    } catch (e) {
      toast.error(e.normalizedMessage || "Failed to load subscription");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleBack = () => {
    navigate(`/${username}/dashboard/subscriptions`);
  };

  const handleEdit = () => {
    navigate(`/${username}/dashboard/subscriptions/${id}/edit`);
  };

  const openDeleteDialog = () => {
    setDeleteDialogOpen(true);
    setDeleteConfirmValue("");
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteConfirmValue("");
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await api.delete(`/subscriptions/${id}`);
      toast.success("Subscription deleted successfully");
      closeDeleteDialog();
      navigate(`/${username}/dashboard/subscriptions`);
    } catch (e) {
      toast.error(e.normalizedMessage || "Failed to delete subscription");
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex flex-col justify-center items-center">
        <Hamster />
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="p-6">
        <button
          onClick={handleBack}
          className="mb-4 inline-flex items-center gap-2 text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="font-medium">Back to Subscriptions</span>
        </button>
        <p className="text-sm text-gray-600">Subscription not found.</p>
      </div>
    );
  }

  const domainName = subscription.domain_name || "";

  const canDelete = hasPermission(PERMISSIONS.SUBSCRIPTIONS_DELETE);
  const canViewPayments = hasPermission(PERMISSIONS.PAYMENTS_VIEW);
  const canManagePayments = hasPermission(PERMISSIONS.PAYMENTS_MANAGE);
  const canViewEmailLogs = hasPermission(PERMISSIONS.NOTIFICATION_LOGS_VIEW);

  const handleCopyPaymentLink = async () => {
    try {
      setCopyingLink(true);
      const res = await api.get(`/subscriptions/${id}/payment-link`);
      const url = res.data?.payment_url;
      if (!url) throw new Error("Could not generate payment link");
      await navigator.clipboard.writeText(url);
      toast.success("Payment link copied to clipboard");
    } catch (e) {
      toast.error(e.normalizedMessage || e.message || "Failed to copy payment link");
    } finally {
      setCopyingLink(false);
    }
  };

  const handleShareWhatsApp = async () => {
    try {
      setCopyingLink(true);
      const res = await api.get(`/subscriptions/${id}/payment-link`);
      const url = res.data?.payment_url;
      if (!url) throw new Error("Could not generate payment link");
      const text = `Hi ${subscription.customer_name || ''}, please renew your subscription for ${domainName || id} (₹${parseFloat(subscription.total || 0).toLocaleString('en-IN')}) using this secure link: ${url}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(e.normalizedMessage || e.message || "Failed to open WhatsApp share");
    } finally {
      setCopyingLink(false);
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 dark:bg-slate-950 overflow-y-auto">
      {/* Header / Navigation */}
      <header className="px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7 pb-0 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-[1600px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5">
            <div className="space-y-1 min-w-0">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 hover:text-blue-700 mb-1.5 transition-colors"
              >
                <ArrowLeft className="w-3 h-3" />
                Back to Subscriptions
              </button>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                {domainName || "Subscription Details"}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                size="sm"
                onClick={() => setIsRenewModalOpen(true)}
                className="rounded-xl px-4 h-10 font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Renew
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={handleEdit}
                className="rounded-xl px-4 h-10 font-bold text-xs border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
              >
                <Edit className="w-3.5 h-3.5 mr-1.5" />
                Edit
              </Button>

              {(canViewPayments || canManagePayments || canDelete) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={copyingLink}
                      className="rounded-xl px-3.5 h-10 font-bold text-xs border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <MoreHorizontal className="w-4 h-4 mr-1.5" />
                      Actions
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
                    {canViewPayments && (
                      <>
                        <DropdownMenuItem
                          onClick={handleCopyPaymentLink}
                          className="rounded-xl cursor-pointer py-2.5 text-xs font-semibold"
                        >
                          <Link2 className="w-4 h-4 mr-2 text-blue-600" />
                          Copy Pay Link
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handleShareWhatsApp}
                          className="rounded-xl cursor-pointer py-2.5 text-xs font-semibold"
                        >
                          <MessageCircle className="w-4 h-4 mr-2 text-emerald-600" />
                          Send on WhatsApp
                        </DropdownMenuItem>
                      </>
                    )}
                    {canManagePayments && (
                      <DropdownMenuItem
                        onClick={() => setIsOfflineModalOpen(true)}
                        className="rounded-xl cursor-pointer py-2.5 text-xs font-semibold"
                      >
                        <Banknote className="w-4 h-4 mr-2 text-slate-600 dark:text-slate-300" />
                        Record Payment
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <>
                        {(canViewPayments || canManagePayments) && <DropdownMenuSeparator />}
                        <DropdownMenuItem
                          onClick={openDeleteDialog}
                          className="rounded-xl cursor-pointer py-2.5 text-xs font-semibold text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-950/30"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Subscription
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          {(canViewPayments || canViewEmailLogs) && (
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar -mb-px">
              <button
                onClick={() => setActiveTab("details")}
                className={`inline-flex items-center gap-2 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === "details"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Subscription Details
              </button>
              {canViewPayments && (
                <button
                  onClick={() => setActiveTab("cycles")}
                  className={`inline-flex items-center gap-2 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === "cycles"
                      ? "border-blue-600 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Billing Cycles
                </button>
              )}
              {canViewEmailLogs && (
                <button
                  onClick={() => setActiveTab("emails")}
                  className={`inline-flex items-center gap-2 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === "emails"
                      ? "border-blue-600 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email History
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-10 space-y-6">
        {activeTab === "cycles" && canViewPayments ? (
          <BillingCyclesTab subscription={subscription} />
        ) : activeTab === "emails" && canViewEmailLogs ? (
          <EntityEmailHistory
            subscriptionId={subscription.sub_id || id}
            title="Subscription Email History"
          />
        ) : (
          <ViewSubscription
            subscription={subscription}
            onEdit={handleEdit}
            onDelete={canDelete ? openDeleteDialog : undefined}
            showActions={false}
          />
        )}
      </div>

      <RecordOfflinePaymentModal
        isOpen={isOfflineModalOpen}
        onClose={() => setIsOfflineModalOpen(false)}
        subscription={subscription}
        onSuccess={() => fetchSubscription()}
      />

      <RenewSubscriptionModal
        isOpen={isRenewModalOpen}
        onClose={() => setIsRenewModalOpen(false)}
        subscription={subscription}
        onSuccess={() => fetchSubscription()}
      />

      {/* Delete confirmation dialog - Premium Styled */}
      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) closeDeleteDialog();
        }}
      >
        <DialogContent className="max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden dark:bg-slate-900">
          <div className="p-10 bg-red-600">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center mb-6 text-white">
              <Trash2 className="w-10 h-10" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-3xl font-black text-white mb-2 tracking-tight">Delete Subscription</DialogTitle>
              <DialogDescription className="text-red-100 text-sm font-medium leading-relaxed opacity-90">
                Type the subscription domain name{" "}
                <span className="font-black text-white underline decoration-2 underline-offset-4 mx-1">"{domainName || "subscription"}"</span>
                to confirm deletion. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="p-10 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="delete-confirm-input-details" className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Subscription Name
              </Label>
              <Input
                id="delete-confirm-input-details"
                value={deleteConfirmValue}
                onChange={(e) => setDeleteConfirmValue(e.target.value)}
                placeholder="Enter subscription name"
                className="h-14 rounded-2xl border-gray-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
              />
            </div>
            <div className="flex gap-4">
              <Button
                variant="ghost"
                onClick={closeDeleteDialog}
                className="rounded-2xl h-14 flex-1 font-black text-[11px] uppercase tracking-[0.2em] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={
                  !domainName ||
                  deleteConfirmValue.trim().toLowerCase() !==
                  domainName.trim().toLowerCase()
                }
                className="bg-red-600 hover:bg-red-700 text-white rounded-2xl h-14 flex-1 font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-red-500/30 active:scale-95 transition-all"
              >
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}




