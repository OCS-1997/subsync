import {
  getBulkAudience,
  getDistinctSubscribedServices,
  getAllActiveVendorsForFilter,
  getAllActiveCustomersForFilter,
  createCampaign,
  updateCampaignStatus,
  logCampaignRecipient,
} from "../models/bulkCommunicationModel.js";
import { sendEmail, renderTemplateString } from "./emailService.js";

const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 350;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

  try {
    await updateCampaignStatus(campaignId, { status: "sending", sentCount: 0, failedCount: 0 });

    for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
      const batch = recipients.slice(i, i + BATCH_SIZE);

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

            await sendEmail({
              to: recipient.primary_email,
              subject: renderedSubject,
              html: renderedHtml,
              logMeta: {
                customer_id: recipient.recipient_type === "vendor" ? null : recipient.customer_id,
                template_key: `bulk_campaign_${campaignId}`,
                source: "bulk_communication",
              },
            });

            sentCount += 1;
            await logCampaignRecipient({
              campaignId,
              customerId: recipient.customer_id,
              email: recipient.primary_email,
              status: "sent",
            });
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

      await updateCampaignStatus(campaignId, {
        status: "sending",
        sentCount,
        failedCount,
      });

      if (i + BATCH_SIZE < recipients.length) {
        await sleep(BATCH_DELAY_MS);
      }
    }

    await updateCampaignStatus(campaignId, {
      status: "completed",
      sentCount,
      failedCount,
      completed: true,
    });
  } catch (err) {
    console.error(`[BulkCommunication] Campaign ${campaignId} failed:`, err);
    await updateCampaignStatus(campaignId, {
      status: "failed",
      sentCount,
      failedCount,
      completed: true,
    });
  }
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

  // Run asynchronously so the HTTP request returns immediately
  setImmediate(() => {
    processCampaignInBackground(campaignId, recipients, subject, bodyHtml);
  });

  return {
    campaignId,
    totalCount: recipients.length,
    status: "queued",
  };
}
