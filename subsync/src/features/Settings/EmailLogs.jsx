import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { toast } from "@/utils/toast";
import api from "@/lib/axiosInstance";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { usePermissions } from "@/context/PermissionsContext.jsx";
import { PERMISSIONS } from "@/constants/permissions.js";
import Hamster from "@/components/animations/Hamster.jsx";
import Pagination from "@/components/layouts/Pagination.jsx";
import { cn } from "@/lib/utils";
import {
  Loader2,
  Mail,
  Search,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Info,
  RefreshCw,
  Eye,
  Ban,
  Calendar as CalendarIcon,
  Filter,
  User,
  Globe,
  Send,
  ShieldAlert,
  ArrowUpRight,
  Hash,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card.jsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";

const SOURCE_LABELS = {
  scheduled_reminder: "Scheduled Reminder",
  manual_reminder: "Manual Reminder",
  reminder: "Reminder",
  renewal_confirmation: "Renewal Confirmation",
  bulk_communication: "Bulk Communication",
  system: "System",
};

const DATE_PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last7days", label: "Last 7 Days" },
  { key: "last30days", label: "Last 30 Days" },
];

const StatusBadge = ({ status }) => {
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

const EmailLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    source: "",
    template_key: "",
    start_date: "",
    end_date: "",
    status: "",
  });
  const [templates, setTemplates] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    blocked: 0,
    queued: 0,
    skipped: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [subscriptionDetails, setSubscriptionDetails] = useState({});
  const [loadingSubId, setLoadingSubId] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);

  const { hasPermission } = usePermissions();
  const navigate = useNavigate();
  const { username } = useParams();
  const canView = hasPermission(PERMISSIONS.NOTIFICATION_LOGS_VIEW);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput) return prev;
        return { ...prev, search: searchInput };
      });
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .get("/email-templates")
      .then((res) => setTemplates(res.data || []))
      .catch((err) => console.error("Failed to load templates:", err));
  }, []);

  const fetchLogs = useCallback(async () => {
    if (!canView) return;

    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, v]) => v !== "")
        ),
      };

      const response = await api.get("/email-logs", { params });
      setLogs(response.data.logs || []);
      if (response.data.stats) {
        setStats(response.data.stats);
      }
      setPagination((prev) => ({
        ...prev,
        total: response.data.total || 0,
        totalPages: response.data.totalPages || 1,
      }));
    } catch (error) {
      toast.error("Failed to load email logs");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [canView, filters, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = (key, value) => {
    const newValue = value === "_all" ? "" : value;
    setFilters((prev) => ({ ...prev, [key]: newValue }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleDatePreset = (preset) => {
    const today = new Date();
    const toStr = (d) => d.toISOString().split("T")[0];
    let start_date = "";
    let end_date = toStr(today);

    if (preset === "today") {
      start_date = toStr(today);
    } else if (preset === "yesterday") {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      start_date = toStr(y);
      end_date = toStr(y);
    } else if (preset === "last7days") {
      const d = new Date(today);
      d.setDate(d.getDate() - 7);
      start_date = toStr(d);
    } else if (preset === "last30days") {
      const d = new Date(today);
      d.setDate(d.getDate() - 30);
      start_date = toStr(d);
    }

    setFilters((prev) => ({ ...prev, start_date, end_date }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setSearchInput("");
    setFilters({
      search: "",
      source: "",
      template_key: "",
      start_date: "",
      end_date: "",
      status: "",
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const fetchSubscriptionDetails = async (subId) => {
    if (subscriptionDetails[subId]) return subscriptionDetails[subId];

    setLoadingSubId(subId);
    try {
      const response = await api.get(`/subscriptions/${subId}`);
      const details = response.data.subscription;
      setSubscriptionDetails((prev) => ({ ...prev, [subId]: details }));
      return details;
    } catch (error) {
      console.error("Failed to load subscription details:", error);
      return null;
    } finally {
      setLoadingSubId(null);
    }
  };

  const SubscriptionCell = ({ subId }) => {
    const [details, setDetails] = useState(subscriptionDetails[subId] || null);
    const [isOpen, setIsOpen] = useState(false);

    if (!subId) {
      return <span className="text-slate-400 text-xs">—</span>;
    }

    const handleOpenChange = async (open) => {
      setIsOpen(open);
      if (open && !details) {
        const fetchedDetails = await fetchSubscriptionDetails(subId);
        setDetails(fetchedDetails);
      }
    };

    return (
      <HoverCard
        openDelay={200}
        closeDelay={100}
        open={isOpen}
        onOpenChange={handleOpenChange}
      >
        <HoverCardTrigger asChild>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/${username}/dashboard/subscriptions/${subId}`);
            }}
            className="text-blue-600 dark:text-blue-400 hover:underline font-mono text-xs font-bold cursor-pointer inline-flex items-center gap-1"
          >
            {subId}
            <Info className="w-3 h-3 opacity-60" />
          </button>
        </HoverCardTrigger>
        <HoverCardContent className="w-80 rounded-2xl" side="right" align="start">
          {loadingSubId === subId ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="ml-2 text-sm">Loading...</span>
            </div>
          ) : details ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-bold text-xs uppercase tracking-wider">
                  Subscription Details
                </h4>
                <Badge
                  variant={details.status === "active" ? "default" : "secondary"}
                >
                  {details.status}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-muted-foreground">Domain</p>
                  <p className="font-medium truncate">
                    {details.domain_name || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total</p>
                  <p className="font-semibold text-primary">
                    {details.currency || "INR"}{" "}
                    {parseFloat(details.total || 0).toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Start Date</p>
                  <p className="font-medium">
                    {details.start_date
                      ? new Date(details.start_date).toLocaleDateString("en-IN")
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">End Date</p>
                  <p className="font-medium">
                    {details.end_date
                      ? new Date(details.end_date).toLocaleDateString("en-IN")
                      : "Never"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-muted-foreground p-3 text-center">
              Failed to load subscription details
            </div>
          )}
        </HoverCardContent>
      </HoverCard>
    );
  };

  const getSourceLabel = (source) => {
    if (!source) return "System";
    return (
      SOURCE_LABELS[source] ||
      source
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    );
  };

  const getTemplateLabel = (templateKey) => {
    if (!templateKey) return null;
    const found = templates.find((t) => t.template_key === templateKey);
    return found ? found.name : templateKey;
  };

  const formatDate = (dateString) => {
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

  const hasActiveFilters =
    searchInput !== "" || Object.values(filters).some((v) => v !== "");

  if (!canView) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4 text-muted-foreground px-4 text-center">
        <ShieldAlert className="w-12 h-12 text-destructive" />
        <p className="text-lg font-bold">No Access</p>
        <p className="text-sm">
          You don't have permission to view email logs.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 min-h-full flex flex-col">
      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 mb-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            <Link
              to={`/${username}/dashboard/settings`}
              className="hover:text-foreground transition-colors"
            >
              Settings
            </Link>
            <span className="opacity-40">/</span>
            <span>Utilities</span>
            <span className="opacity-40">/</span>
            <span className="text-blue-500">Email Logs</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
            Email Logs
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium max-w-2xl">
            See all emails sent to customers and check if they were delivered.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-card border border-slate-100 dark:border-slate-800 rounded-2xl px-3 h-11 shadow-sm">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Rows
            </span>
            <Select
              value={String(pagination.limit)}
              onValueChange={(val) =>
                setPagination((prev) => ({
                  ...prev,
                  limit: parseInt(val, 10),
                  page: 1,
                }))
              }
            >
              <SelectTrigger className="h-7 w-[64px] border-0 bg-transparent font-black text-xs focus:ring-0 px-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="rounded-2xl h-11 border-slate-100 dark:border-slate-800 font-black uppercase text-[10px] tracking-widest px-5 shadow-sm"
          >
            <RefreshCw
              className={cn("h-4 w-4 mr-2", loading && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Delivery Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {[
          {
            key: "",
            label: "Total Emails",
            value: stats.total,
            icon: Mail,
            accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
            ring: "ring-blue-500/30 border-blue-500/30",
          },
          {
            key: "sent",
            label: "Sent",
            value: stats.sent,
            icon: CheckCircle2,
            accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
            ring: "ring-emerald-500/30 border-emerald-500/30",
          },
          {
            key: "failed",
            label: "Failed",
            value: stats.failed,
            icon: XCircle,
            accent: "text-rose-600 dark:text-rose-400 bg-rose-500/10",
            ring: "ring-rose-500/30 border-rose-500/30",
          },
          {
            key: "blocked",
            label: "Blocked",
            value: stats.blocked,
            icon: Ban,
            accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
            ring: "ring-amber-500/30 border-amber-500/30",
          },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = filters.status === item.key && (item.key !== "" || filters.status === "");
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handleFilterChange("status", item.key)}
              className={cn(
                "text-left p-4 sm:p-5 rounded-3xl bg-card border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-3",
                filters.status === item.key && item.key !== "" && `ring-2 ${item.ring}`
              )}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
                  {item.label}
                </p>
                <p className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums mt-1">
                  {item.value.toLocaleString("en-IN")}
                </p>
              </div>
              <div
                className={cn(
                  "h-10 w-10 sm:h-11 sm:w-11 rounded-2xl flex items-center justify-center shrink-0",
                  item.accent
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Hub */}
      <Card className="rounded-[2rem] border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none mb-6 sm:mb-8">
        <CardContent className="p-5 sm:p-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5 mb-5">
            <div className="sm:col-span-2 space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block">
                Search Recipient / Customer / Subject
              </label>
              <div className="relative group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <Input
                  placeholder="Email, customer, subject, domain, Sub ID..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-10 h-11 rounded-xl border-slate-100 dark:border-slate-800 focus:ring-blue-500/20 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block">
                Email Type
              </label>
              <Select
                value={filters.source || "_all"}
                onValueChange={(value) => handleFilterChange("source", value)}
              >
                <SelectTrigger className="h-11 rounded-xl border-slate-100 dark:border-slate-800 text-xs font-semibold">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="_all">All types</SelectItem>
                  <SelectItem value="scheduled_reminder">
                    Scheduled Reminder
                  </SelectItem>
                  <SelectItem value="manual_reminder">
                    Manual Reminder
                  </SelectItem>
                  <SelectItem value="renewal_confirmation">
                    Renewal Confirmation
                  </SelectItem>
                  <SelectItem value="bulk_communication">
                    Bulk Communication
                  </SelectItem>
                  <SelectItem value="reminder">Legacy Reminder</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block">
                Template
              </label>
              <Select
                value={filters.template_key || "_all"}
                onValueChange={(value) =>
                  handleFilterChange("template_key", value)
                }
              >
                <SelectTrigger className="h-11 rounded-xl border-slate-100 dark:border-slate-800 text-xs font-semibold">
                  <SelectValue placeholder="All templates" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="_all">All templates</SelectItem>
                  {templates.map((template) => (
                    <SelectItem
                      key={template.template_key}
                      value={template.template_key}
                    >
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block">
                From Date
              </label>
              <div className="relative">
                <CalendarIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) =>
                    handleFilterChange("start_date", e.target.value)
                  }
                  className="pl-10 h-11 rounded-xl border-slate-100 dark:border-slate-800 tabular-nums text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block">
                To Date
              </label>
              <div className="relative">
                <CalendarIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  type="date"
                  value={filters.end_date}
                  onChange={(e) =>
                    handleFilterChange("end_date", e.target.value)
                  }
                  className="pl-10 h-11 rounded-xl border-slate-100 dark:border-slate-800 tabular-nums text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/60">
            <div className="flex flex-wrap items-center gap-2">
              {hasActiveFilters && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl h-9 px-3.5 font-black uppercase text-[10px] tracking-widest"
                  >
                    <X className="h-3.5 w-3.5 mr-1.5" />
                    Reset Filters
                  </Button>
                  <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
                </>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                {DATE_PRESETS.map((preset) => (
                  <Button
                    key={preset.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleDatePreset(preset.key)}
                    className="rounded-xl h-9 px-3 border-slate-100 dark:border-slate-800 font-bold uppercase text-[9px] tracking-[0.15em] text-slate-500 hover:border-blue-500/30 hover:text-blue-500 transition-all"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-blue-500/5 border border-blue-500/10">
              <Send className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
                Found: {pagination.total.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <Card className="rounded-[2rem] border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none flex-1 overflow-hidden flex flex-col">
        <CardContent className="p-0 flex-1 flex flex-col">
          {loading ? (
            <div className="flex-1 min-h-[360px] flex flex-col items-center justify-center gap-4 py-16">
              <Hamster />
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 animate-pulse">
                Loading email logs...
              </p>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex-1 min-h-[360px] flex flex-col items-center justify-center gap-3 py-16 px-4 text-center">
              <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-1">
                <Mail className="w-7 h-7" />
              </div>
              <p className="text-base font-bold text-foreground">
                No email logs found
              </p>
              <p className="text-sm text-muted-foreground max-w-sm">
                {hasActiveFilters
                  ? "No emails match your current filter criteria. Try resetting your filters."
                  : "All outgoing customer emails and their delivery statuses will appear here once sent."}
              </p>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="mt-2 rounded-xl"
                >
                  <Filter className="w-3.5 h-3.5 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto flex-1">
                <table className="min-w-full text-sm">
                  <thead className="bg-[#FBFCFE] dark:bg-slate-900/80 border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] whitespace-nowrap">
                        Sent At
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Recipient & Subject
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Customer
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Type / Template
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Subscription
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        View
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/40">
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 cursor-pointer transition-colors group"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDate(log.sent_at)}
                        </td>
                        <td className="px-6 py-4 max-w-[280px]">
                          <p
                            className="font-semibold text-foreground truncate"
                            title={log.recipient_email}
                          >
                            {log.recipient_email || "N/A"}
                          </p>
                          <p
                            className="text-xs text-muted-foreground truncate mt-0.5"
                            title={log.subject || ""}
                          >
                            {log.subject || "No subject"}
                          </p>
                        </td>
                        <td className="px-6 py-4 max-w-[180px]">
                          {log.customer_id ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(
                                  `/${username}/dashboard/customers/${log.customer_id}`
                                );
                              }}
                              className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 max-w-full"
                              title={log.customer_name || log.customer_id}
                            >
                              <span className="truncate">
                                {log.customer_name || log.customer_id}
                              </span>
                              <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {log.customer_name || "—"}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-bold text-foreground block">
                            {getSourceLabel(log.source)}
                          </span>
                          {log.template_key && (
                            <span className="text-[11px] text-muted-foreground truncate max-w-[160px] block">
                              {getTemplateLabel(log.template_key)}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-0.5">
                            <SubscriptionCell subId={log.subscription_id} />
                            {log.domain_name && (
                              <span className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                                {log.domain_name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={log.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-xl opacity-70 group-hover:opacity-100 group-hover:bg-blue-500/10 group-hover:text-blue-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLog(log);
                            }}
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Card List */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/60">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="p-4 space-y-3 hover:bg-slate-50/60 dark:hover:bg-slate-900/40 active:bg-slate-100/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={log.status} />
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {formatDate(log.sent_at)}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-foreground break-all">
                        {log.recipient_email || "N/A"}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                        {log.subject || "No subject"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold text-slate-600 dark:text-slate-300">
                        {getSourceLabel(log.source)}
                      </span>

                      {log.customer_id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(
                              `/${username}/dashboard/customers/${log.customer_id}`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold inline-flex items-center gap-1"
                        >
                          <User className="w-3 h-3" />
                          {log.customer_name || log.customer_id}
                        </button>
                      )}

                      {log.subscription_id && (
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono font-semibold">
                          {log.subscription_id}
                        </span>
                      )}
                    </div>

                    {log.error && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 rounded-xl px-3 py-2 line-clamp-2">
                        {log.error}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Shared App Pagination */}
          {!loading && pagination.total > 0 && (
            <Pagination
              currentPage={pagination.page}
              setCurrentPage={(page) =>
                setPagination((prev) => ({ ...prev, page }))
              }
              totalPages={pagination.totalPages}
              totalRecords={pagination.total}
            />
          )}
        </CardContent>
      </Card>

      {/* Detail View Modal */}
      <Dialog
        open={Boolean(selectedLog)}
        onOpenChange={(open) => !open && setSelectedLog(null)}
      >
        <DialogContent className="max-w-2xl rounded-[2rem] sm:rounded-[2.5rem] border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 p-0 overflow-hidden">
          <DialogHeader className="p-6 sm:p-8 bg-slate-50/60 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4 pr-6">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 bg-blue-500/10 rounded-2xl flex items-center justify-center shrink-0">
                  <Mail className="text-blue-500" size={22} />
                </div>
                <div>
                  <DialogTitle className="text-xl sm:text-2xl font-black uppercase tracking-tight">
                    Email Details
                  </DialogTitle>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">
                    LOG ID #{selectedLog?.id}
                  </p>
                </div>
              </div>
              {selectedLog && <StatusBadge status={selectedLog.status} />}
            </div>
          </DialogHeader>

          {selectedLog && (
            <div className="p-6 sm:p-8 space-y-5 max-h-[68vh] overflow-y-auto custom-scrollbar">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 space-y-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                    Recipient(s)
                  </p>
                  <p className="text-sm font-bold break-all">
                    {selectedLog.recipient_email || "N/A"}
                  </p>
                </div>
                <div className="border-t border-slate-200/60 dark:border-slate-800 pt-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                    Subject Line
                  </p>
                  <p className="text-sm font-semibold">
                    {selectedLog.subject || "—"}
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
                    {formatDate(selectedLog.sent_at)}
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Customer
                    </span>
                  </div>
                  {selectedLog.customer_id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLog(null);
                        navigate(
                          `/${username}/dashboard/customers/${selectedLog.customer_id}`
                        );
                      }}
                      className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      {selectedLog.customer_name || selectedLog.customer_id}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <p className="text-sm font-bold text-muted-foreground">
                      {selectedLog.customer_name || "—"}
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
                    {getSourceLabel(selectedLog.source)}
                  </p>
                  {selectedLog.template_key && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {getTemplateLabel(selectedLog.template_key)}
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
                  {selectedLog.subscription_id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLog(null);
                        navigate(
                          `/${username}/dashboard/subscriptions/${selectedLog.subscription_id}`
                        );
                      }}
                      className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      {selectedLog.subscription_id}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <p className="text-sm font-bold text-muted-foreground">—</p>
                  )}
                  {selectedLog.domain_name && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedLog.domain_name}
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
                  {selectedLog.provider_id || "N/A"}
                </p>
              </div>

              {selectedLog.error && (
                <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                  <div className="flex items-center gap-2 mb-1.5">
                    <XCircle className="h-4 w-4 text-rose-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 dark:text-rose-400">
                      Error Message
                    </span>
                  </div>
                  <p className="text-xs font-mono text-rose-700 dark:text-rose-300 break-words leading-relaxed">
                    {selectedLog.error}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmailLogs;
