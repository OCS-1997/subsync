import { useEffect, useState, useCallback } from "react";
import { toast } from "@/utils/toast";
import api from "@/lib/axiosInstance";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { usePermissions } from "@/context/PermissionsContext.jsx";
import { PERMISSIONS } from "@/constants/permissions.js";
import EmailLogDetailModal, {
  EmailStatusBadge,
  formatEmailDate,
  getEmailSourceLabel,
} from "./EmailLogDetailModal.jsx";
import {
  Mail,
  Loader2,
  Eye,
  RotateCw,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function EntityEmailHistory({
  customerId = null,
  subscriptionId = null,
  title = "Email History",
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resendingId, setResendingId] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const { hasPermission } = usePermissions();
  const canView = hasPermission(PERMISSIONS.NOTIFICATION_LOGS_VIEW);

  const fetchLogs = useCallback(async () => {
    if (!canView || (!customerId && !subscriptionId)) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };
      if (customerId) params.customer_id = customerId;
      if (subscriptionId) params.subscription_id = subscriptionId;

      const res = await api.get("/email-logs", { params });
      setLogs(res.data.logs || []);
      setPagination((prev) => ({
        ...prev,
        total: res.data.total || 0,
        totalPages: res.data.totalPages || 1,
      }));
    } catch (err) {
      console.error("Failed to load email history:", err);
    } finally {
      setLoading(false);
    }
  }, [canView, customerId, subscriptionId, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  if (!canView) return null;

  const handleQuickResend = async (e, log) => {
    e.stopPropagation();
    try {
      setResendingId(log.id);
      const res = await api.post(`/email-logs/${log.id}/resend`);
      toast.success(res.data?.message || "Email resent successfully");
      fetchLogs();
    } catch (err) {
      toast.error(
        err.response?.data?.error || err.message || "Failed to resend email"
      );
    } finally {
      setResendingId(null);
    }
  };

  return (
    <>
      <Card className="rounded-[2rem] border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <CardHeader className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black uppercase tracking-tight">
                {title}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {pagination.total} {pagination.total === 1 ? "email" : "emails"} recorded
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="rounded-xl h-9 text-xs font-bold"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Loading emails...
              </span>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center px-4 text-muted-foreground">
              <Mail className="w-8 h-8 mx-auto opacity-25 mb-2" />
              <p className="text-sm font-semibold text-foreground">
                No emails sent yet
              </p>
              <p className="text-xs mt-0.5">
                Any reminders, confirmations, or campaigns sent here will show up automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {logs.map((log) => {
                const canResend = Boolean(
                  log.has_body || (log.subscription_id && log.template_key)
                );
                return (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <EmailStatusBadge status={log.status} />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          {getEmailSourceLabel(log.source)}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          • {formatEmailDate(log.sent_at)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-foreground truncate">
                        {log.subject || "No subject"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        To: {log.recipient_email}
                      </p>
                      {log.error && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 truncate">
                          {log.error}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {canResend && (log.status === "failed" || log.status === "blocked") && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={resendingId === log.id}
                          onClick={(e) => handleQuickResend(e, log)}
                          className="h-8 rounded-xl text-xs font-bold"
                        >
                          {resendingId === log.id ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                          ) : (
                            <RotateCw className="w-3.5 h-3.5 mr-1" />
                          )}
                          Resend
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="h-8 rounded-xl text-xs font-bold"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && pagination.totalPages > 1 && (
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg px-2.5"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg px-2.5"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <EmailLogDetailModal
        logId={selectedLog?.id}
        initialLog={selectedLog}
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        onResent={fetchLogs}
      />
    </>
  );
}
