import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@/utils/toast";
import api from "@/lib/axiosInstance";
import { Button } from "@/components/ui/button.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { cn } from "@/lib/utils";
import {
  Mail,
  Calendar as CalendarIcon,
  User,
  Send,
  Globe,
  Hash,
  XCircle,
  CheckCircle2,
  Ban,
  Clock,
  AlertCircle,
  ArrowUpRight,
  RotateCw,
  Loader2,
  Eye,
  FileText,
} from "lucide-react";

const SOURCE_LABELS = {
  scheduled_reminder: "Scheduled Reminder",
  manual_reminder: "Manual Reminder",
  manual_resend: "Manual Resend",
  reminder: "Reminder",
  renewal_confirmation: "Renewal Confirmation",
  bulk_communication: "Bulk Communication",
  system: "System",
};

export const EmailStatusBadge = ({ status }) => {
  const styles = {
    sent: {
      icon: CheckCircle2,
      className:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    failed: {
      icon: XCircle,
      className:
        "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    },
    blocked: {
      icon: Ban,
      className:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    },
    queued: {
      icon: Clock,
      className:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    },
    skipped: {
      icon: AlertCircle,
      className:
        "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
    },
  };

  const config = styles[status] || styles.sent;
  const Icon = config.icon;

  return (
    <Badge
      className={cn(
        "text-[9px] font-black uppercase tracking-widest border px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 w-fit",
        config.className
      )}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {status || "unknown"}
    </Badge>
  );
};

export const getEmailSourceLabel = (source) => {
  if (!source) return "System";
  return (
    SOURCE_LABELS[source] ||
    source
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
};

export const formatEmailDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function EmailLogDetailModal({
  logId,
  initialLog = null,
  templates = [],
  isOpen,
  onClose,
  onResent,
}) {
  const [fullLog, setFullLog] = useState(initialLog);
  const [loadingBody, setLoadingBody] = useState(false);
  const [resending, setResending] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const navigate = useNavigate();
  const { username } = useParams();

  useEffect(() => {
    setFullLog(initialLog);
    setActiveTab("details");
  }, [initialLog, logId]);

  useEffect(() => {
    if (!isOpen || !logId) return;
    let cancelled = false;

    const fetchDetail = async () => {
      setLoadingBody(true);
      try {
        const res = await api.get(`/email-logs/${logId}`);
        if (!cancelled && res.data) {
          setFullLog(res.data);
        }
      } catch (err) {
        console.error("Failed to fetch email log details:", err);
      } finally {
        if (!cancelled) setLoadingBody(false);
      }
    };

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [isOpen, logId]);

  const log = fullLog || initialLog;

  const getTemplateLabel = (templateKey) => {
    if (!templateKey) return null;
    const found = templates.find((t) => t.template_key === templateKey);
    return found ? found.name : templateKey;
  };

  const canResend = Boolean(
    log && (log.body_html || (log.subscription_id && log.template_key))
  );

  const handleResend = async () => {
    if (!log?.id) return;
    try {
      setResending(true);
      const res = await api.post(`/email-logs/${log.id}/resend`);
      toast.success(res.data?.message || "Email resent successfully");
      onResent?.();
      onClose?.();
    } catch (err) {
      toast.error(
        err.response?.data?.error || err.message || "Failed to resend email"
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
      <DialogContent className="max-w-3xl rounded-[2rem] sm:rounded-[2.5rem] border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 p-0 overflow-hidden">
        <DialogHeader className="p-6 sm:p-8 bg-slate-50/60 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-6">
            <div className="flex items-center gap-3.5">
              <div className="h-11 w-11 bg-blue-500/10 rounded-2xl flex items-center justify-center shrink-0">
                <Mail className="text-blue-500" size={22} />
              </div>
              <div>
                <DialogTitle className="text-xl sm:text-2xl font-black uppercase tracking-tight">
                  Email Details
                </DialogTitle>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">
                  LOG ID #{log?.id}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {log && <EmailStatusBadge status={log.status} />}
              {canResend && (
                <Button
                  size="sm"
                  onClick={handleResend}
                  disabled={resending}
                  className="rounded-xl h-9 px-4 font-black uppercase text-[10px] tracking-widest bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {resending ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <RotateCw className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Resend
                </Button>
              )}
            </div>
          </div>

          {/* Modal Tabs */}
          <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-200/60 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
                activeTab === "details"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              )}
            >
              <FileText className="w-3.5 h-3.5" />
              Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
                activeTab === "preview"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              Email Preview
            </button>
          </div>
        </DialogHeader>

        {log && (
          <div className="p-6 sm:p-8 max-h-[65vh] overflow-y-auto custom-scrollbar">
            {activeTab === "preview" ? (
              loadingBody ? (
                <div className="h-[320px] flex flex-col items-center justify-center gap-3 text-muted-foreground">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                  <p className="text-xs font-bold uppercase tracking-widest">
                    Loading email preview...
                  </p>
                </div>
              ) : log.body_html ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground bg-slate-50 dark:bg-slate-900/50 px-4 py-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="truncate">
                      <strong>To:</strong> {log.recipient_email}
                    </span>
                    <span className="truncate">
                      <strong>Subject:</strong> {log.subject || "—"}
                    </span>
                  </div>
                  <iframe
                    title={`Email Preview #${log.id}`}
                    srcDoc={log.body_html}
                    sandbox=""
                    className="w-full h-[420px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
                  />
                </div>
              ) : (
                <div className="h-[260px] flex flex-col items-center justify-center gap-2 text-center px-4 text-muted-foreground bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                  <Mail className="w-8 h-8 opacity-30" />
                  <p className="text-sm font-bold text-foreground">
                    Preview not available for this older email
                  </p>
                  <p className="text-xs max-w-sm">
                    HTML previews are saved automatically for all new emails sent from the system.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-5">
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 space-y-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      Recipient(s)
                    </p>
                    <p className="text-sm font-bold break-all">
                      {log.recipient_email || "N/A"}
                    </p>
                  </div>
                  <div className="border-t border-slate-200/60 dark:border-slate-800 pt-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                      Subject Line
                    </p>
                    <p className="text-sm font-semibold">
                      {log.subject || "—"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 mb-2">
                      <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Sent At
                      </span>
                    </div>
                    <p className="text-sm font-bold tabular-nums">
                      {formatEmailDate(log.sent_at)}
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Customer
                      </span>
                    </div>
                    {log.customer_id || log.resolved_customer_id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.();
                          navigate(
                            `/${username}/dashboard/customers/${
                              log.resolved_customer_id || log.customer_id
                            }`
                          );
                        }}
                        className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        {log.customer_name ||
                          log.resolved_customer_id ||
                          log.customer_id}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <p className="text-sm font-bold text-muted-foreground">
                        {log.customer_name || "—"}
                      </p>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Send className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Type & Template
                      </span>
                    </div>
                    <p className="text-sm font-bold">
                      {getEmailSourceLabel(log.source)}
                    </p>
                    {log.template_key && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {getTemplateLabel(log.template_key)}
                      </p>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Globe className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Subscription
                      </span>
                    </div>
                    {log.subscription_id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.();
                          navigate(
                            `/${username}/dashboard/subscriptions/${log.subscription_id}`
                          );
                        }}
                        className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        {log.subscription_id}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <p className="text-sm font-bold text-muted-foreground">
                        —
                      </p>
                    )}
                    {log.domain_name && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {log.domain_name}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Hash className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Message ID
                    </span>
                  </div>
                  <p className="font-mono text-xs break-all text-slate-600 dark:text-slate-300">
                    {log.provider_id || "N/A"}
                  </p>
                </div>

                {log.error && (
                  <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                    <div className="flex items-center gap-2 mb-1.5">
                      <XCircle className="h-4 w-4 text-rose-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
                        Error Message
                      </span>
                    </div>
                    <p className="text-xs font-mono text-rose-700 dark:text-rose-300 break-words leading-relaxed">
                      {log.error}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
