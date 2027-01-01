import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, Loader2, AlertCircle, Users, RefreshCw, MailCheck, MailX, Clock } from "lucide-react";
import { toast } from "@/utils/toast";
import { PageHeader } from "@/components/ui/breadcrumb.jsx";
import Pagination from "@/components/layouts/Pagination";
import GenericTable from "@/components/layouts/GenericTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  getBulkFilterOptions,
  previewBulkAudience,
  sendTestBulkEmail,
  sendBulkCampaign,
  listBulkCampaigns,
  resendFailedBulkCampaign,
} from "./api/bulkCommunicationApi";

const STEPS = [
  { id: 1, label: "Audience" },
  { id: 2, label: "Compose" },
  { id: 3, label: "Review & Send" },
];

export default function BulkCommunicationPage() {
  const [view, setView] = useState("wizard"); // 'wizard' | 'history'
  const [step, setStep] = useState(1);

  // Audience state
  const [recipientType, setRecipientType] = useState("customers"); // 'customers' | 'vendors' | 'both'
  const [audienceMode, setAudienceMode] = useState("filtered"); // 'all' | 'filtered'
  const [availableServices, setAvailableServices] = useState([]);
  const [availableStatuses, setAvailableStatuses] = useState(["Active", "Soon Expiring", "Expired", "Renewed"]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState(["Active", "Soon Expiring"]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedRecipientKeys, setSelectedRecipientKeys] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [loadingAudience, setLoadingAudience] = useState(false);
  const [audienceError, setAudienceError] = useState(null);
  const selectAllRef = useRef(null);

  // Composer state
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState(
    `<p>Hi {{customer_name}},</p>\n<p>We are writing to share an important update regarding your <strong>{{service_name}}</strong> subscription ({{domain_name}}).</p>\n<p>Best regards,<br/>OCS Team</p>`
  );
  const [composeTab, setComposeTab] = useState("write"); // 'write' | 'preview'
  const editorRef = useRef(null);
  const { username } = useParams();
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingCampaign, setSendingCampaign] = useState(false);

  // History state
  const [campaigns, setCampaigns] = useState([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [resendingCampaignId, setResendingCampaignId] = useState(null);
  const [campaignPage, setCampaignPage] = useState(1);
  const [campaignTotalPages, setCampaignTotalPages] = useState(1);
  const [campaignTotalRecords, setCampaignTotalRecords] = useState(0);
  const [campaignSearch, setCampaignSearch] = useState("");
  const CAMPAIGNS_PER_PAGE = 10;

  useEffect(() => {
    getBulkFilterOptions()
      .then((res) => {
        if (res.services) setAvailableServices(res.services);
        if (res.statuses) setAvailableStatuses(res.statuses);
      })
      .catch((err) => console.error("Failed to load filter options:", err));
  }, []);

  const fetchAudience = useCallback(async () => {
    setLoadingAudience(true);
    setAudienceError(null);
    try {
      const res = await previewBulkAudience({
        recipientType,
        audienceMode,
        services: selectedServices,
        statuses: selectedStatuses,
        includeArchived,
        search,
      });
      setRecipients(res.recipients || []);
    } catch (err) {
      console.error("Failed to preview audience:", err);
      setAudienceError(err?.response?.data?.message || "Could not load recipients. Please try again.");
    } finally {
      setLoadingAudience(false);
    }
  }, [recipientType, audienceMode, selectedServices, selectedStatuses, includeArchived, search]);

  useEffect(() => {
    const timer = setTimeout(fetchAudience, 250);
    return () => clearTimeout(timer);
  }, [fetchAudience]);

  const fetchCampaigns = useCallback(async (pageOverride = campaignPage, searchOverride = campaignSearch) => {
    setLoadingCampaigns(true);
    try {
      const res = await listBulkCampaigns({
        page: pageOverride,
        limit: CAMPAIGNS_PER_PAGE,
        search: searchOverride,
      });
      setCampaigns(res.campaigns || []);
      if (res.pagination) {
        setCampaignTotalPages(res.pagination.totalPages || 1);
        setCampaignTotalRecords(res.pagination.totalRecords || 0);
      }
    } catch (err) {
      console.error("Failed to load campaigns:", err);
      toast.error("Failed to load sent campaigns");
    } finally {
      setLoadingCampaigns(false);
    }
  }, [campaignPage, campaignSearch]);

  useEffect(() => {
    if (view === "history") {
      const timer = setTimeout(() => {
        fetchCampaigns(campaignPage, campaignSearch);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [view, campaignPage, campaignSearch, fetchCampaigns]);

  const handleResendFailed = async (campaignId) => {
    setResendingCampaignId(campaignId);
    try {
      const res = await resendFailedBulkCampaign(campaignId);
      toast.success(res.message || "Retrying failed recipients...");
      await fetchCampaigns(campaignPage, campaignSearch);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to resend failed recipients");
    } finally {
      setResendingCampaignId(null);
    }
  };

  const getRecipientKey = (r) =>
    r.recipient_type === "vendor"
      ? `vendor_${r.vendor_id || r.customer_id}`
      : `customer_${r.customer_id}`;

  const activeRecipients = useMemo(
    () => recipients.filter((r) => selectedRecipientKeys.includes(getRecipientKey(r))),
    [recipients, selectedRecipientKeys]
  );

  const showCustomerFilters = recipientType === "customers" || recipientType === "both";

  const allVisibleSelected =
    recipients.length > 0 && activeRecipients.length === recipients.length;
  const someVisibleSelected =
    activeRecipients.length > 0 && activeRecipients.length < recipients.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const activeFilterCount = useMemo(() => {
    if (!showCustomerFilters) return 0;
    if (audienceMode === "all") return 1;
    let count = selectedStatuses.length + selectedServices.length;
    if (includeArchived) count += 1;
    return count;
  }, [showCustomerFilters, audienceMode, selectedStatuses, selectedServices, includeArchived]);

  const clearAllFilters = () => {
    setSearch("");
    setAudienceMode("filtered");
    setSelectedStatuses([]);
    setSelectedServices([]);
    setIncludeArchived(false);
  };

  const toggleService = (service) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const toggleStatus = (status) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const toggleExclude = (recipient) => {
    const key = getRecipientKey(recipient);
    setSelectedRecipientKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectAllRecipients = () => {
    const visibleKeys = recipients.map((r) => getRecipientKey(r));
    setSelectedRecipientKeys((prev) => Array.from(new Set([...prev, ...visibleKeys])));
  };

  const deselectAllRecipients = () => {
    const visibleSet = new Set(recipients.map((r) => getRecipientKey(r)));
    setSelectedRecipientKeys((prev) => prev.filter((k) => !visibleSet.has(k)));
  };

  const insertVariable = (variable) => {
    const token = ` {{${variable}}} `;
    if (editorRef.current && composeTab === "write") {
      editorRef.current.focus();
      document.execCommand("insertText", false, token);
      setBodyHtml(editorRef.current.innerHTML);
    } else {
      setBodyHtml((prev) => `${prev}${token}`);
    }
  };

  const applyFormat = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    setBodyHtml(editorRef.current.innerHTML);
  };

  const handleInsertLink = () => {
    const url = window.prompt("Enter URL (e.g. https://ocs365.in):");
    if (url) {
      applyFormat("createLink", url);
    }
  };

  useEffect(() => {
    if (step === 2 && composeTab === "write" && editorRef.current) {
      if (editorRef.current.innerHTML !== bodyHtml) {
        editorRef.current.innerHTML = bodyHtml;
      }
    }
  }, [step, composeTab]);

  const applyTemplatePreview = useCallback((str, sample) => {
    if (!str) return "";
    const vars = {
      customer_name: sample.customer_name || "Customer",
      domain_name: sample.domains || "example.ai",
      service_name: sample.services || "Google Workspace",
      email: sample.primary_email || "customer@example.com",
    };
    return str.replace(/\{\{?\s*(customer_name|domain_name|service_name|email)\s*\}?\}/g, (_, key) => vars[key] ?? "");
  }, []);

  const previewSample = useMemo(
    () =>
      activeRecipients[0] || {
        customer_name: "Alex Morgan",
        primary_email: "alex@acme.ai",
        domains: "acme.ai",
        services: "Google Workspace",
      },
    [activeRecipients]
  );

  const renderedPreviewSubject = useMemo(
    () => applyTemplatePreview(subject, previewSample),
    [subject, previewSample, applyTemplatePreview]
  );

  const renderedPreviewHtml = useMemo(() => {
    const body = applyTemplatePreview(bodyHtml, previewSample);
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #ffffff; color: #1f2937; font-size: 14px; line-height: 1.6; }
    .ocs-logo-header { text-align: center; padding: 16px 20px 12px; background-color: #ffffff; border-bottom: 1px solid #e5e7eb; }
    .ocs-logo-header img { height: 40px; width: auto; display: inline-block; border: 0; }
    .email-body { padding: 20px 24px; }
    a { color: #2563eb; }
  </style>
</head>
<body>
  <div class="ocs-logo-header">
    <img src="/logo.png" alt="Online Consultancy Services (OCS)" />
  </div>
  <div class="email-body">${body}</div>
</body>
</html>`;
  }, [bodyHtml, previewSample, applyTemplatePreview]);

  const handleSendTest = async () => {
    if (!testEmail.trim() || !subject.trim() || !bodyHtml.trim()) {
      toast.error("Enter a test email, subject, and message body first.");
      return;
    }
    setSendingTest(true);
    try {
      await sendTestBulkEmail({
        to: testEmail.trim(),
        subject,
        bodyHtml,
        sampleRecipient: activeRecipients[0] || {},
      });
      toast.success(`Test email sent to ${testEmail.trim()}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to send test email.");
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendCampaign = async () => {
    if (!subject.trim() || !bodyHtml.trim()) {
      toast.error("Subject and email body are required.");
      return;
    }
    if (activeRecipients.length === 0) {
      toast.error("No recipients selected.");
      return;
    }

    setSendingCampaign(true);
    try {
      const chosenCustomerIds = activeRecipients
        .filter((r) => r.recipient_type !== "vendor")
        .map((r) => r.customer_id);
      const chosenVendorIds = activeRecipients
        .filter((r) => r.recipient_type === "vendor")
        .map((r) => r.vendor_id || r.customer_id);

      const res = await sendBulkCampaign({
        filters: {
          recipientType,
          audienceMode,
          services: selectedServices,
          customerIds: chosenCustomerIds,
          vendorIds: chosenVendorIds,
          statuses: selectedStatuses,
          includeArchived,
          search,
          explicitSelection: true,
        },
        subject,
        bodyHtml,
      });
      toast.success(res.message || `Campaign ${res.campaignId} queued for ${res.totalCount} recipients.`);
      setView("history");
      fetchCampaigns();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to start campaign.");
    } finally {
      setSendingCampaign(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f6f8fc] dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="w-full px-4 sm:px-8 py-4 sm:py-8 max-w-[1700px] mx-auto space-y-6">
        <PageHeader
          title="Bulk Communication"
          breadcrumbItems={[
            { label: "Marketing" },
            { label: "Bulk Communication" },
          ]}
          actions={
            <div className="inline-flex rounded-full bg-white dark:bg-gray-900 p-1 border border-gray-200 dark:border-gray-800 shadow-sm">
              <button
                onClick={() => setView("wizard")}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                  view === "wizard"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                }`}
              >
                Compose
              </button>
              <button
                onClick={() => setView("history")}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                  view === "history"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                }`}
              >
                Sent Campaigns
              </button>
            </div>
          }
        />

        {view === "wizard" ? (
          <>
            {/* Slim Horizontal Stepper */}
            <nav
              aria-label="Campaign steps"
              className="flex items-center gap-2 sm:gap-4 px-4 py-2.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm overflow-x-auto"
            >
              {STEPS.map((s, idx) => {
                const isActive = step === s.id;
                const isDone = step > s.id;
                return (
                  <React.Fragment key={s.id}>
                    <button
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                        isActive
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          : isDone
                          ? "text-emerald-600 dark:text-emerald-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : isDone
                            ? "bg-emerald-500 text-white"
                            : "bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {isDone ? "✓" : s.id}
                      </span>
                      <span>{s.label}</span>
                    </button>
                    {idx < STEPS.length - 1 && (
                      <div className="h-px flex-1 min-w-[16px] bg-gray-200 dark:bg-gray-800" />
                    )}
                  </React.Fragment>
                );
              })}
            </nav>

            {/* STEP 1: AUDIENCE */}
            {step === 1 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-clip">
                <div className="p-4 sm:p-6 space-y-4">
                  {/* Top Row: Audience Type */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 w-full sm:w-auto">
                      {[
                        { key: "customers", label: "Customers Only" },
                        { key: "vendors", label: "Vendors Only" },
                        { key: "both", label: "Both" },
                      ].map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setRecipientType(opt.key)}
                          className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                            recipientType === opt.key
                              ? "bg-blue-600 text-white shadow-sm"
                              : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {loadingAudience
                        ? "Loading recipients..."
                        : `${recipients.length} matching ${recipients.length === 1 ? "recipient" : "recipients"}`}
                    </div>
                  </div>

                  {/* Single Search + Filters Row */}
                  <div className="flex items-center gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search recipients by name, email, or domain"
                        placeholder={
                          showCustomerFilters
                            ? "Search by name, email, or domain/TLD (e.g. .ai)..."
                            : "Search vendors by name or email..."
                        }
                        className="w-full pl-10 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch("")}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {showCustomerFilters && (
                      <button
                        type="button"
                        onClick={() => setFiltersOpen((o) => !o)}
                        aria-expanded={filtersOpen}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                          filtersOpen || activeFilterCount > 0
                            ? "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300"
                            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        <span>Filters</span>
                        {activeFilterCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-600 text-white leading-none">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Active Filter Chips (always visible when filters apply) */}
                  {showCustomerFilters && activeFilterCount > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {audienceMode === "all" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          All Customers (no subscription filter)
                          <button
                            type="button"
                            onClick={() => setAudienceMode("filtered")}
                            aria-label="Switch back to filtered customers"
                            className="hover:opacity-75 focus-visible:outline-none"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ) : (
                        <>
                          {selectedStatuses.map((status) => (
                            <span
                              key={status}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                            >
                              Status: {status}
                              <button
                                type="button"
                                onClick={() => toggleStatus(status)}
                                aria-label={`Remove ${status} status filter`}
                                className="hover:opacity-75 focus-visible:outline-none"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          {selectedServices.map((service) => (
                            <span
                              key={service}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700"
                            >
                              Service: {service}
                              <button
                                type="button"
                                onClick={() => toggleService(service)}
                                aria-label={`Remove ${service} service filter`}
                                className="hover:opacity-75 focus-visible:outline-none"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          {includeArchived && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              Include archived
                              <button
                                type="button"
                                onClick={() => setIncludeArchived(false)}
                                aria-label="Remove include archived filter"
                                className="hover:opacity-75 focus-visible:outline-none"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Collapsible Filters Panel (closed by default, hidden for Vendors Only) */}
                  {showCustomerFilters && filtersOpen && (
                    <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                          Customer Filter Mode
                        </span>
                        <div className="inline-flex rounded-xl bg-gray-200/70 dark:bg-gray-800 p-1">
                          <button
                            type="button"
                            onClick={() => setAudienceMode("all")}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                              audienceMode === "all"
                                ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm"
                                : "text-gray-600 dark:text-gray-400"
                            }`}
                          >
                            All Customers
                          </button>
                          <button
                            type="button"
                            onClick={() => setAudienceMode("filtered")}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                              audienceMode === "filtered"
                                ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm"
                                : "text-gray-600 dark:text-gray-400"
                            }`}
                          >
                            Filter by Service / Status
                          </button>
                        </div>
                      </div>

                      {audienceMode === "filtered" && (
                        <>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                              Subscription Status
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {availableStatuses.map((status) => (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => toggleStatus(status)}
                                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                                    selectedStatuses.includes(status)
                                      ? "bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                      : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50"
                                  }`}
                                >
                                  {status}
                                </button>
                              ))}
                            </div>
                          </div>

                          {availableServices.length > 0 && (
                            <div>
                              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                Services ({selectedServices.length === 0 ? "All services" : `${selectedServices.length} selected`})
                              </label>
                              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                                {availableServices.map((service) => {
                                  const active = selectedServices.includes(service);
                                  return (
                                    <button
                                      key={service}
                                      type="button"
                                      onClick={() => toggleService(service)}
                                      className={`px-3 py-1 rounded-full text-xs font-medium border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                                        active
                                          ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                                          : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400"
                                      }`}
                                    >
                                      {service}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={includeArchived}
                              onChange={(e) => setIncludeArchived(e.target.checked)}
                              className="rounded text-blue-600 focus:ring-blue-500/40"
                            />
                            Include archived subscriptions
                          </label>
                        </>
                      )}
                    </div>
                  )}

                  {/* Recipient Checkbox List */}
                  <div className="max-h-[420px] min-h-[260px] overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                    {loadingAudience && recipients.length === 0 ? (
                      <div className="p-12 flex flex-col items-center justify-center gap-2 text-gray-400">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        <span className="text-sm">Loading recipients...</span>
                      </div>
                    ) : audienceError ? (
                      <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
                        <AlertCircle className="w-7 h-7 text-rose-500" />
                        <p className="text-sm text-gray-600 dark:text-gray-300">{audienceError}</p>
                        <button
                          type="button"
                          onClick={fetchAudience}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Retry
                        </button>
                      </div>
                    ) : recipients.length === 0 ? (
                      <div className="p-10 flex flex-col items-center justify-center gap-2 text-center">
                        <Users className="w-7 h-7 text-gray-300 dark:text-gray-700" />
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                          No matching recipients found
                        </p>
                        <p className="text-xs text-gray-400">
                          Try a different search term or adjust your filters.
                        </p>
                        {(search || activeFilterCount > 0) && (
                          <button
                            type="button"
                            onClick={clearAllFilters}
                            className="mt-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                          >
                            Reset search & filters
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        {/* Select all first row */}
                        <label className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold bg-gray-50 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <input
                              ref={selectAllRef}
                              type="checkbox"
                              checked={allVisibleSelected}
                              onChange={() =>
                                allVisibleSelected ? deselectAllRecipients() : selectAllRecipients()
                              }
                              className="rounded text-blue-600 focus:ring-blue-500/40"
                            />
                            <span className="text-gray-700 dark:text-gray-200">
                              Select all ({recipients.length})
                            </span>
                          </div>
                          {loadingAudience && (
                            <span className="inline-flex items-center gap-1 text-gray-400 font-normal">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              Updating...
                            </span>
                          )}
                        </label>

                        {recipients.map((r) => {
                          const isVendor = r.recipient_type === "vendor";
                          const rowKey = getRecipientKey(r);
                          const checked = selectedRecipientKeys.includes(rowKey);
                          return (
                            <label
                              key={rowKey}
                              className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                                checked
                                  ? "bg-blue-50/40 dark:bg-blue-950/20"
                                  : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleExclude(r)}
                                  className="rounded text-blue-600 focus:ring-blue-500/40"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-gray-900 dark:text-white truncate">
                                      {r.customer_name}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        isVendor
                                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                      }`}
                                    >
                                      {isVendor ? "Vendor" : "Customer"}
                                    </span>
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">{r.primary_email}</div>
                                </div>
                              </div>
                              <div className="text-right text-xs text-gray-400 hidden sm:block max-w-xs truncate">
                                {r.domains || r.services || (isVendor ? "Vendor" : "Customer")}
                              </div>
                            </label>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>

                {/* Sticky Footer */}
                <div className="sticky bottom-0 z-10 px-4 sm:px-6 py-3.5 bg-gray-50/95 dark:bg-gray-900/95 backdrop-blur-sm border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200">
                      {activeRecipients.length} of {recipients.length} selected
                    </span>
                    {activeRecipients.length > 0 && (
                      <button
                        type="button"
                        onClick={deselectAllRecipients}
                        className="text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={activeRecipients.length === 0}
                    onClick={() => setStep(2)}
                    className="px-5 py-2 rounded-full text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                  >
                    Next: Compose Email →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: GMAIL-STYLE COMPOSE */}
            {step === 2 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                {/* Gmail-like Header */}
                <div className="px-6 py-3 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-200">New Message</span>
                  <div className="inline-flex rounded-lg bg-gray-200/70 dark:bg-gray-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setComposeTab("write")}
                      className={`px-3 py-1 rounded-md text-xs font-medium ${
                        composeTab === "write" ? "bg-white dark:bg-gray-800 shadow-sm" : "text-gray-500"
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editorRef.current) {
                          setBodyHtml(editorRef.current.innerHTML);
                        }
                        setComposeTab("preview");
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-medium ${
                        composeTab === "preview" ? "bg-white dark:bg-gray-800 shadow-sm" : "text-gray-500"
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                {/* To Row */}
                <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 text-sm">
                  <span className="text-gray-400 w-14">To</span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 hover:bg-blue-100"
                  >
                    <span>
                      {activeRecipients.length} Recipient{activeRecipients.length === 1 ? "" : "s"}
                    </span>
                    <span className="opacity-60">• Edit</span>
                  </button>
                </div>

                {/* Subject Row */}
                <div className="px-6 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 text-sm">
                  <span className="text-gray-400 w-14">Subject</span>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Write a clear subject line..."
                    className="flex-1 bg-transparent focus:outline-none text-gray-900 dark:text-white font-medium"
                  />
                </div>

                {/* Body */}
                <div className="p-6 space-y-3">
                  {composeTab === "write" ? (
                    <>
                      {/* Rich Text Toolbar + Variable Chips */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => applyFormat("bold")}
                            title="Bold"
                            className="px-2.5 py-1 text-xs font-bold rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat("italic")}
                            title="Italic"
                            className="px-2.5 py-1 text-xs italic rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat("underline")}
                            title="Underline"
                            className="px-2.5 py-1 text-xs underline rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            U
                          </button>
                          <span className="h-4 w-px bg-gray-200 dark:bg-gray-700 mx-1" />
                          <button
                            type="button"
                            onClick={() => applyFormat("insertUnorderedList")}
                            title="Bullet List"
                            className="px-2.5 py-1 text-xs rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            • List
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat("insertOrderedList")}
                            title="Numbered List"
                            className="px-2.5 py-1 text-xs rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            1. List
                          </button>
                          <button
                            type="button"
                            onClick={handleInsertLink}
                            title="Insert Link"
                            className="px-2.5 py-1 text-xs rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            🔗 Link
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-gray-400 mr-1">Insert:</span>
                          {["customer_name", "domain_name", "service_name"].map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => insertVariable(v)}
                              className="px-2.5 py-1 text-xs rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                            >
                              + {v}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onInput={(e) => setBodyHtml(e.currentTarget.innerHTML)}
                        className="w-full min-h-[280px] p-4 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-blue-500/20 prose prose-sm dark:prose-invert max-w-none"
                      />
                    </>
                  ) : (
                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">To: </span>
                          {previewSample.customer_name} &lt;{previewSample.primary_email || "customer@example.com"}&gt;
                        </div>
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">Subject: </span>
                          <span className="text-gray-900 dark:text-white font-medium">
                            {renderedPreviewSubject || "(No subject)"}
                          </span>
                        </div>
                      </div>
                      <iframe
                        title="Email Preview"
                        srcDoc={renderedPreviewHtml}
                        sandbox=""
                        className="w-full h-[380px] bg-white border-0"
                      />
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900/60 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-200/60 dark:text-gray-300"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={!subject.trim() || !bodyHtml.trim()}
                    onClick={() => setStep(3)}
                    className="px-5 py-2 rounded-full text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition"
                  >
                    Next: Review &amp; Send →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: REVIEW & SEND */}
            {step === 3 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-6 space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold">Ready to Send</h2>
                    <p className="text-xs text-gray-500">
                      Send a quick test email to yourself, then dispatch to {activeRecipients.length} customers.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                      <div className="text-xs text-gray-500">Audience</div>
                      <div className="text-xl font-semibold mt-1">{activeRecipients.length} Recipients</div>
                    </div>
                    <div className="sm:col-span-2 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                      <div className="text-xs text-gray-500">Subject (Preview)</div>
                      <div className="text-sm font-medium mt-1 truncate">{renderedPreviewSubject || subject}</div>
                    </div>
                  </div>

                  {/* Email Preview in Review */}
                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                    <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300">
                      Message Preview ({previewSample.customer_name})
                    </div>
                    <iframe
                      title="Review Email Preview"
                      srcDoc={renderedPreviewHtml}
                      sandbox=""
                      className="w-full h-[320px] bg-white border-0"
                    />
                  </div>

                  {/* Test Email Box */}
                  <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Send a Test Email First</div>
                      <div className="text-xs text-gray-500">Verify formatting before sending to everyone.</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={testEmail}
                        onChange={(e) => setTestEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                      />
                      <button
                        type="button"
                        onClick={handleSendTest}
                        disabled={sendingTest}
                        className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50"
                      >
                        {sendingTest ? "Sending..." : "Send Test"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900/60 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-200/60 dark:text-gray-300"
                  >
                    ← Back to Compose
                  </button>
                  <button
                    type="button"
                    onClick={handleSendCampaign}
                    disabled={sendingCampaign || activeRecipients.length === 0}
                    className="px-6 py-2.5 rounded-full text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 shadow-sm transition"
                  >
                    {sendingCampaign
                      ? "Queueing..."
                      : `Send to ${activeRecipients.length} Recipient${activeRecipients.length === 1 ? "" : "s"}`}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* CAMPAIGN HISTORY */
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Sent Campaigns</h2>
                    <Badge variant="secondary" className="text-xs font-semibold">
                      {campaignTotalRecords} total
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Track delivery counts and retry failed recipients in one click.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={campaignSearch}
                      onChange={(e) => {
                        setCampaignSearch(e.target.value);
                        setCampaignPage(1);
                      }}
                      placeholder="Search subject, ID, sender..."
                      className="pl-9 h-9 rounded-full text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fetchCampaigns(campaignPage, campaignSearch)}
                    disabled={loadingCampaigns}
                    className="rounded-full h-9 px-3.5 text-xs gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingCampaigns ? "animate-spin" : ""}`} />
                    Refresh
                  </Button>
                </div>
              </div>

              {loadingCampaigns && campaigns.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-sm text-gray-500 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading campaigns...
                </div>
              ) : (
                <>
                  <GenericTable
                    primaryKey="campaign_id"
                    cellPadding="px-5"
                    headers={[
                      { key: "subject_col", label: "Campaign", align: "left" },
                      { key: "total_count", label: "Recipients", align: "center" },
                      { key: "delivery_col", label: "Sent / Failed", align: "center" },
                      { key: "campaign_status_col", label: "Status", align: "center" },
                      { key: "created_by", label: "Sent By", align: "left" },
                      { key: "created_at_col", label: "Date", align: "center" },
                      { key: "actions", label: "Actions", align: "center" },
                    ]}
                    data={campaigns.map((c) => {
                      const statusLower = String(c.status || "").toLowerCase();
                      const statusClass =
                        statusLower === "completed" && Number(c.failed_count) === 0
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/40"
                          : statusLower === "failed" || (statusLower === "completed" && Number(c.failed_count) > 0)
                          ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800/40"
                          : statusLower === "sending" || statusLower === "queued"
                          ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/40"
                          : "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300";

                      return {
                        ...c,
                        subject_col: (
                          <div className="max-w-xs">
                            <p className="font-semibold text-gray-900 dark:text-gray-100 truncate" title={c.subject}>
                              {c.subject}
                            </p>
                            <p className="text-[11px] font-normal text-gray-400 mt-0.5">{c.campaign_id}</p>
                          </div>
                        ),
                        delivery_col: (
                          <div className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                              <MailCheck className="w-3.5 h-3.5" />
                              {c.sent_count}
                            </span>
                            <span className="text-gray-300 dark:text-gray-700">/</span>
                            <span className={`inline-flex items-center gap-1 font-semibold ${Number(c.failed_count) > 0 ? "text-red-500" : "text-gray-400"}`}>
                              <MailX className="w-3.5 h-3.5" />
                              {c.failed_count}
                            </span>
                          </div>
                        ),
                        campaign_status_col: (
                          <Badge variant="outline" className={`capitalize text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusClass}`}>
                            {statusLower === "sending" && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                            {statusLower === "queued" && <Clock className="w-3 h-3 mr-1" />}
                            {statusLower === "completed" && Number(c.failed_count) > 0 ? "Partial" : c.status}
                          </Badge>
                        ),
                        created_at_col: (
                          <span className="text-xs font-normal text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {new Date(c.created_at).toLocaleString()}
                          </span>
                        ),
                        actions:
                          c.status !== "sending" && (Number(c.failed_count) > 0 || c.status === "failed") ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleResendFailed(c.campaign_id)}
                              disabled={resendingCampaignId === c.campaign_id}
                              className="h-8 px-3 rounded-full text-xs border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 gap-1.5"
                            >
                              {resendingCampaignId === c.campaign_id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                              Resend Failed ({c.failed_count})
                            </Button>
                          ) : (
                            <span className="text-xs text-gray-400 font-normal">—</span>
                          ),
                      };
                    })}
                  />

                  <Pagination
                    currentPage={campaignPage}
                    setCurrentPage={setCampaignPage}
                    totalPages={campaignTotalPages}
                    totalRecords={campaignTotalRecords}
                  />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
