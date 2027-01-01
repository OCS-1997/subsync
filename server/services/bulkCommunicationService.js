import {
  getBulkAudience,
  getDistinctSubscribedServices,
  getAllActiveVendorsForFilter,
  getAllActiveCustomersForFilter,
  createCampaign,
  updateCampaignStatus,
  logCampaignRecipient,
  getCampaignById,
  getProcessedCampaignEmails,
  getFailedCampaignRecipients,
  updateCampaignRecipientStatus,
  recalculateCampaignStats,
} from "../models/bulkCommunicationModel.js";
import { sendEmail, renderTemplateString, getActiveEmailProvider } from "./emailService.js";
import { bulkCommunicationQueue } from "../queues/queueConfig.js";

const DEFAULT_MAX_RETRIES = parseInt(process.env.BULK_MAX_RETRIES || "3", 10);
const DEFAULT_RETRY_BASE_MS = parseInt(process.env.BULK_RETRY_BASE_MS || "2000", 10);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getBulkBatchConfig() {
  const provider = getActiveEmailProvider({ isBulk: true });
  const isSmtp = provider === "smtp";
  const batchSize = parseInt(process.env.BULK_BATCH_SIZE || (isSmtp ? "2" : "10"), 10);
  const delayMs = parseInt(process.env.BULK_BATCH_DELAY_MS || (isSmtp ? "1500" : "350"), 10);
  return {
    batchSize: Number.isFinite(batchSize) && batchSize > 0 ? batchSize : 2,
    delayMs: Number.isFinite(delayMs) && delayMs >= 0 ? delayMs : 1500,
  };
}

function isTransientEmailError(resultOrError) {
  if (!resultOrError) return false;
  if (resultOrError.blocked) return false;

  const code = String(resultOrError.errorCode || resultOrError.code || "").toUpperCase();
  const msg = String(resultOrError.error || resultOrError.message || "").toLowerCase();

  if (["421", "429", "450", "451", "452", "454", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "ESOCKET"].includes(code)) {
    return true;
  }
  if (/454|429|too many login attempts|rate limit|try again later|temporarily|timeout|econnreset|econnrefused/.test(msg)) {
    return true;
  }
  return false;
}

async function sendEmailWithRetry(emailPayload, { maxRetries = DEFAULT_MAX_RETRIES, baseDelayMs = DEFAULT_RETRY_BASE_MS } = {}) {
  let lastResult = { success: false, providerId: null, error: "Unknown send error", errorCode: null };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await sendEmail({ ...emailPayload, isBulk: true });
      if (result?.success) {
        return result;
      }
      lastResult = result || lastResult;

      if (attempt < maxRetries && isTransientEmailError(lastResult)) {
        const jitter = Math.floor(Math.random() * 500);
        const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
        console.warn(`[BulkCommunication] Transient failure for ${emailPayload.to} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms: ${lastResult.error}`);
        await sleep(delay);
        continue;
      }
      return lastResult;
    } catch (err) {
      lastResult = {
        success: false,
        providerId: null,
        error: err?.message || "Unknown send error",
        errorCode: err?.responseCode || err?.code || null,
      };
      if (attempt < maxRetries && isTransientEmailError(lastResult)) {
        const jitter = Math.floor(Math.random() * 500);
        const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
        console.warn(`[BulkCommunication] Exception for ${emailPayload.to} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms: ${lastResult.error}`);
        await sleep(delay);
        continue;
      }
      return lastResult;
    }
  }

  return lastResult;
}

export async function previewAudienceService(filters = {}) {
  const recipients = await getBulkAudience(filters);
  return {
    totalCount: recipients.length,
    recipients,
  };
}

export async function getFilterOptionsService() {
  const [services, vendors, customers] = await Promise.all([
    getDistinctSubscribedServices(),
    getAllActiveVendorsForFilter(),
    getAllActiveCustomersForFilter(),
  ]);
  return {
    services,
    vendors,
    customers,
    statuses: ["Active", "Soon Expiring", "Expired", "Renewed"],
  };
}

export async function sendTestBulkEmailService({ to, subject, bodyHtml, sampleRecipient = {} }) {
  const context = {
    customer_name: sampleRecipient.customer_name || "Valued Customer",
    domain_name: sampleRecipient.domains || "example.ai",
    service_name: sampleRecipient.services || "Google Workspace",
    email: to,
  };

  const renderedSubject = renderTemplateString(subject, context, { noEscape: true });
  const renderedHtml = renderTemplateString(bodyHtml, context, { noEscape: true });

  await sendEmail({
    to,
    subject: `[TEST] ${renderedSubject}`,
    html: renderedHtml,
    isBulk: true,
    logMeta: {
      template_key: "bulk_test",
      source: "bulk_communication",
    },
  });

  return { success: true, to };
}

async function processCampaignInBackground(campaignId, recipients, subject, bodyHtml) {
  let sentCount = 0;
  let failedCount = 0;
  const { batchSize, delayMs } = getBulkBatchConfig();

  try {
    // Idempotency guard: if job resumes after a restart, skip already-processed emails
    const processedEmails = await getProcessedCampaignEmails(campaignId);
    const pendingRecipients = recipients.filter(
      (r) => !processedEmails.has(String(r.primary_email || "").toLowerCase().trim())
    );

    if (processedEmails.size > 0) {
      await recalculateCampaignStats(campaignId);
    }
    await updateCampaignStatus(campaignId, { status: "sending" });

    for (let i = 0; i < pendingRecipients.length; i += batchSize) {
      const batch = pendingRecipients.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (recipient) => {
          const context = {
            customer_name: recipient.customer_name || "Customer",
            domain_name: recipient.domains || "",
            service_name: recipient.services || "",
            email: recipient.primary_email,
          };

          try {
            const renderedSubject = renderTemplateString(subject, context, { noEscape: true });
            const renderedHtml = renderTemplateString(bodyHtml, context, { noEscape: true });

            const result = await sendEmailWithRetry({
              to: recipient.primary_email,
              subject: renderedSubject,
              html: renderedHtml,
              logMeta: {
                customer_id: recipient.recipient_type === "vendor" ? null : recipient.customer_id,
                template_key: `bulk_campaign_${campaignId}`,
                source: "bulk_communication",
              },
            });

            if (result?.success) {
              sentCount += 1;
              await logCampaignRecipient({
                campaignId,
                customerId: recipient.customer_id,
                email: recipient.primary_email,
                status: "sent",
              });
            } else {
              failedCount += 1;
              await logCampaignRecipient({
                campaignId,
                customerId: recipient.customer_id,
                email: recipient.primary_email,
                status: "failed",
                errorMessage: result?.error || "Unknown send error",
              });
            }
          } catch (err) {
            failedCount += 1;
            await logCampaignRecipient({
              campaignId,
              customerId: recipient.customer_id,
              email: recipient.primary_email,
              status: "failed",
              errorMessage: err?.message || "Unknown send error",
            });
          }
        })
      );

      await recalculateCampaignStats(campaignId);

      if (i + batchSize < pendingRecipients.length && delayMs > 0) {
        await sleep(delayMs);
      }
    }

    await recalculateCampaignStats(campaignId);
  } catch (err) {
    console.error(`[BulkCommunication] Campaign ${campaignId} failed:`, err);
    await updateCampaignStatus(campaignId, {
      status: "failed",
      completed: true,
    });
  }
}

async function processResendFailedInBackground(campaign, failedRecipients) {
  const { campaign_id: campaignId, subject, body_html: bodyHtml } = campaign;
  const { batchSize, delayMs } = getBulkBatchConfig();

  try {
    await updateCampaignStatus(campaignId, { status: "sending" });

    for (let i = 0; i < failedRecipients.length; i += batchSize) {
      const batch = failedRecipients.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (recipient) => {
          const context = {
            customer_name: recipient.customer_name || "Customer",
            domain_name: recipient.domains || "",
            service_name: recipient.services || "",
            email: recipient.primary_email,
          };

          try {
            const renderedSubject = renderTemplateString(subject, context, { noEscape: true });
            const renderedHtml = renderTemplateString(bodyHtml, context, { noEscape: true });

            const result = await sendEmailWithRetry({
              to: recipient.primary_email,
              subject: renderedSubject,
              html: renderedHtml,
              logMeta: {
                customer_id: recipient.recipient_type === "vendor" ? null : recipient.customer_id,
                template_key: `bulk_campaign_${campaignId}`,
                source: "bulk_communication",
              },
            });

            if (recipient.id) {
              await updateCampaignRecipientStatus({
                id: recipient.id,
                status: result?.success ? "sent" : "failed",
                errorMessage: result?.success ? null : (result?.error || "Unknown send error"),
              });
            } else {
              await logCampaignRecipient({
                campaignId,
                customerId: recipient.customer_id || "UNKNOWN",
                email: recipient.primary_email,
                status: result?.success ? "sent" : "failed",
                errorMessage: result?.success ? null : (result?.error || "Unknown send error"),
              });
            }
          } catch (err) {
            if (recipient.id) {
              await updateCampaignRecipientStatus({
                id: recipient.id,
                status: "failed",
                errorMessage: err?.message || "Unknown send error",
              });
            }
          }
        })
      );

      await recalculateCampaignStats(campaignId);

      if (i + batchSize < failedRecipients.length && delayMs > 0) {
        await sleep(delayMs);
      }
    }

    await recalculateCampaignStats(campaignId);
  } catch (err) {
    console.error(`[BulkCommunication] Resend failed for campaign ${campaignId} errored:`, err);
    await recalculateCampaignStats(campaignId);
  }
}

export async function runBulkCampaignJob({ campaignId, recipients, subject, bodyHtml }) {
  return await processCampaignInBackground(campaignId, recipients, subject, bodyHtml);
}

export async function runResendFailedJob(campaignId) {
  const campaign = await getCampaignById(campaignId);
  if (!campaign) {
    throw new Error(`Campaign not found: ${campaignId}`);
  }
  const failedRecipients = await getFailedCampaignRecipients(campaignId);
  if (!failedRecipients.length) {
    await recalculateCampaignStats(campaignId);
    return;
  }
  return await processResendFailedInBackground(campaign, failedRecipients);
}

export async function resendFailedCampaignService(campaignId) {
  const campaign = await getCampaignById(campaignId);
  if (!campaign) {
    const err = new Error("Campaign not found");
    err.statusCode = 404;
    throw err;
  }

  if (campaign.status === "sending") {
    const err = new Error("Campaign is currently sending. Please wait for it to finish.");
    err.statusCode = 400;
    throw err;
  }

  const failedRecipients = await getFailedCampaignRecipients(campaignId);
  if (!failedRecipients.length) {
    const err = new Error("No failed recipients found for this campaign.");
    err.statusCode = 400;
    throw err;
  }

  await updateCampaignStatus(campaignId, { status: "queued" });

  try {
    await bulkCommunicationQueue.add(
      "resend-failed",
      { campaignId },
      { jobId: `resend-${campaignId}-${Date.now()}` }
    );
  } catch (queueErr) {
    console.warn("[BulkCommunication] BullMQ unavailable, falling back to in-process resend:", queueErr.message);
    setImmediate(() => {
      processResendFailedInBackground(campaign, failedRecipients);
    });
  }

  return {
    campaignId,
    retryCount: failedRecipients.length,
    status: "queued",
  };
}

export async function startBulkCampaignService({
  filters = {},
  subject,
  bodyHtml,
  templateKey = null,
  createdBy = null,
}) {
  const recipients = await getBulkAudience(filters);

  if (!recipients.length) {
    throw new Error("No matching recipients found for the selected filters.");
  }

  const campaignId = await createCampaign({
    subject,
    bodyHtml,
    templateKey,
    filters,
    totalCount: recipients.length,
    createdBy,
  });

  try {
    await bulkCommunicationQueue.add(
      "send-campaign",
      { campaignId, recipients, subject, bodyHtml },
      { jobId: `campaign-${campaignId}` }
    );
  } catch (queueErr) {
    console.warn("[BulkCommunication] BullMQ unavailable, falling back to in-process send:", queueErr.message);
    setImmediate(() => {
      processCampaignInBackground(campaignId, recipients, subject, bodyHtml);
    });
  }

  return {
    campaignId,
    totalCount: recipients.length,
    status: "queued",
  };
}
