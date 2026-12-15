import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "@/utils/toast";
import {
  getBulkFilterOptions,
  previewBulkAudience,
  sendTestBulkEmail,
  sendBulkCampaign,
  listBulkCampaigns,
} from "./api/bulkCommunicationApi";

const STEPS = [
  { id: 1, label: "Audience", hint: "Who should receive this?" },
  { id: 2, label: "Compose", hint: "Write your message" },
  { id: 3, label: "Review & Send", hint: "Test & dispatch" },
];

export default function BulkCommunicationPage() {
  const [view, setView] = useState("wizard"); // 'wizard' | 'history'
  const [step, setStep] = useState(1);

  // Audience state
  const [audienceMode, setAudienceMode] = useState("filtered"); // 'all' | 'filtered'
  const [availableServices, setAvailableServices] = useState([]);
  const [availableStatuses, setAvailableStatuses] = useState(["Active", "Soon Expiring", "Expired", "Renewed"]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [domainQuery, setDomainQuery] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState(["Active", "Soon Expiring"]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [excludedIds, setExcludedIds] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [loadingAudience, setLoadingAudience] = useState(false);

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
    try {
      const res = await previewBulkAudience({
        audienceMode,
        services: selectedServices,
        domainQuery,
        statuses: selectedStatuses,
        includeArchived,
        search,
      });
      setRecipients(res.recipients || []);
    } catch (err) {
      console.error("Failed to preview audience:", err);
    } finally {
      setLoadingAudience(false);
    }
  }, [audienceMode, selectedServices, domainQuery, selectedStatuses, includeArchived, search]);

  useEffect(() => {
    const timer = setTimeout(fetchAudience, 250);
    return () => clearTimeout(timer);
  }, [fetchAudience]);

  const fetchCampaigns = useCallback(async () => {
    setLoadingCampaigns(true);
    try {
      const res = await listBulkCampaigns();
      setCampaigns(res.campaigns || []);
    } catch (err) {
      console.error("Failed to load campaigns:", err);
    } finally {
      setLoadingCampaigns(false);
    }
  }, []);

  useEffect(() => {
    if (view === "history") {
      fetchCampaigns();
    }
  }, [view, fetchCampaigns]);

  const activeRecipients = useMemo(
    () => recipients.filter((r) => !excludedIds.includes(r.customer_id)),
    [recipients, excludedIds]
  );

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

  const toggleExclude = (customerId) => {
    setExcludedIds((prev) =>
      prev.includes(customerId) ? prev.filter((id) => id !== customerId) : [...prev, customerId]
    );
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

  const renderedPreviewHtml = useMemo(() => {
    const sample = activeRecipients[0] || {
      customer_name: "Alex Morgan",
      domains: "acme.ai",
      services: "Google Workspace",
    };
    return bodyHtml
      .replace(/\{\{\s*customer_name\s*\}\}/g, sample.customer_name || "Customer")
      .replace(/\{\{\s*domain_name\s*\}\}/g, sample.domains || "example.ai")
      .replace(/\{\{\s*service_name\s*\}\}/g, sample.services || "Google Workspace");
  }, [bodyHtml, activeRecipients]);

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
      const res = await sendBulkCampaign({
        filters: {
          audienceMode,
          services: selectedServices,
          domainQuery,
          statuses: selectedStatuses,
          includeArchived,
          search,
          excludedCustomerIds: excludedIds,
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
      <div className="w-full px-6 py-6 space-y-6">
        {/* Top Bar with Breadcrumbs */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200 dark:border-gray-800">
          <div>
            <nav className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1">
              <Link to={`/${username}/dashboard`} className="hover:text-gray-900 dark:hover:text-white">
                Dashboard
              </Link>
              <span>/</span>
              <span>Marketing</span>
              <span>/</span>
              <span className="text-gray-900 dark:text-white font-medium">Bulk Communication</span>
            </nav>
            <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
              Bulk Communication
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Select your audience, compose like Gmail, and dispatch in safe batches.
            </p>
          </div>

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
        </header>

        {view === "wizard" ? (
          <>
            {/* Stepper */}
            <nav className="grid grid-cols-3 gap-3">
              {STEPS.map((s) => {
                const isActive = step === s.id;
                const isDone = step > s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    className={`text-left p-3.5 rounded-2xl border transition ${
                      isActive
                        ? "bg-white dark:bg-gray-900 border-blue-500 shadow-sm ring-1 ring-blue-500/20"
                        : isDone
                        ? "bg-white/80 dark:bg-gray-900/80 border-emerald-200 dark:border-emerald-900"
                        : "bg-white/50 dark:bg-gray-900/40 border-gray-200 dark:border-gray-800 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : isDone
                            ? "bg-emerald-500 text-white"
                            : "bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {isDone ? "✓" : s.id}
                      </span>
                      <span className="font-medium text-sm">{s.label}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 pl-8">{s.hint}</p>
                  </button>
                );
              })}
            </nav>

            {/* STEP 1: AUDIENCE */}
            {step === 1 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="p-6 space-y-6">
                  {/* Mode Toggle */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100 dark:border-gray-800">
                    <div>
                      <h2 className="text-lg font-semibold">Choose Recipients</h2>
                      <p className="text-xs text-gray-500">
                        Send to everyone or narrow down by service, domain, or subscription status.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
                      <button
                        type="button"
                        onClick={() => setAudienceMode("all")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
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
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                          audienceMode === "filtered"
                            ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm"
                            : "text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        Filter by Service / Domain
                      </button>
                    </div>
                  </div>

                  {audienceMode === "filtered" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                          Domain or TLD (e.g. .ai, google, acme.com)
                        </label>
                        <input
                          type="text"
                          value={domainQuery}
                          onChange={(e) => setDomainQuery(e.target.value)}
                          placeholder="Type domain or TLD..."
                          className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:bg-white dark:focus:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>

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
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                                selectedStatuses.includes(status)
                                  ? "bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                                  : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50"
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                          Services ({selectedServices.length === 0 ? "All services" : `${selectedServices.length} selected`})
                        </label>
                        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40">
                          {availableServices.length === 0 ? (
                            <span className="text-xs text-gray-400">No services found</span>
                          ) : (
                            availableServices.map((service) => {
                              const active = selectedServices.includes(service);
                              return (
                                <button
                                  key={service}
                                  type="button"
                                  onClick={() => toggleService(service)}
                                  className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                                    active
                                      ? "bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900"
                                      : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400"
                                  }`}
                                >
                                  {service}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recipient Preview List */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                          {activeRecipients.length} Selected
                        </span>
                        {loadingAudience && <span className="text-xs text-gray-400">Updating...</span>}
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search name or email..."
                          className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                        />
                        {audienceMode === "filtered" && (
                          <label className="flex items-center gap-1.5 text-xs text-gray-500 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={includeArchived}
                              onChange={(e) => setIncludeArchived(e.target.checked)}
                            />
                            Include archived
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                      {recipients.length === 0 ? (
                        <div className="p-8 text-center text-sm text-gray-400">
                          No matching customers found.
                        </div>
                      ) : (
                        recipients.map((r) => {
                          const checked = !excludedIds.includes(r.customer_id);
                          return (
                            <label
                              key={r.customer_id}
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleExclude(r.customer_id)}
                                  className="rounded text-blue-600"
                                />
                                <div className="min-w-0">
                                  <div className="font-medium text-gray-900 dark:text-white truncate">
                                    {r.customer_name}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">{r.primary_email}</div>
                                </div>
                              </div>
                              <div className="text-right text-xs text-gray-400 hidden sm:block max-w-xs truncate">
                                {r.domains || r.services || "Customer"}
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900/60 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                  <button
                    type="button"
                    disabled={activeRecipients.length === 0}
                    onClick={() => setStep(2)}
                    className="px-5 py-2 rounded-full text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition"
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
                      onClick={() => setComposeTab("preview")}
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
                    <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 min-h-[260px]">
                      <div className="text-xs text-gray-400 mb-3 pb-2 border-b dark:border-gray-800">
                        Previewing with: {activeRecipients[0]?.customer_name || "Sample Customer"}
                      </div>
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: renderedPreviewHtml }}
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
                      <div className="text-xs text-gray-500">Subject</div>
                      <div className="text-sm font-medium mt-1 truncate">{subject}</div>
                    </div>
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
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Sent Campaigns</h2>
              <button
                onClick={fetchCampaigns}
                className="px-3.5 py-1.5 text-xs font-medium rounded-full border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Refresh
              </button>
            </div>

            {loadingCampaigns ? (
              <p className="text-sm text-gray-500">Loading campaigns...</p>
            ) : campaigns.length === 0 ? (
              <p className="text-sm text-gray-500 py-8 text-center">No bulk campaigns sent yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-gray-500 border-b border-gray-100 dark:border-gray-800">
                    <tr>
                      <th className="py-2.5 pr-4">Subject</th>
                      <th className="py-2.5 pr-4">Recipients</th>
                      <th className="py-2.5 pr-4">Sent / Failed</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">By</th>
                      <th className="py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {campaigns.map((c) => (
                      <tr key={c.campaign_id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                        <td className="py-3 pr-4 font-medium">{c.subject}</td>
                        <td className="py-3 pr-4">{c.total_count}</td>
                        <td className="py-3 pr-4">
                          <span className="text-emerald-600 font-medium">{c.sent_count}</span> /{" "}
                          <span className="text-red-500 font-medium">{c.failed_count}</span>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium capitalize bg-gray-100 dark:bg-gray-800">
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-gray-500">{c.created_by}</td>
                        <td className="py-3 text-xs text-gray-500">
                          {new Date(c.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
