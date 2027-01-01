import {
  previewAudienceService,
  getFilterOptionsService,
  sendTestBulkEmailService,
  startBulkCampaignService,
  resendFailedCampaignService,
} from "../services/bulkCommunicationService.js";
import { listCampaigns, getCampaignDetails } from "../models/bulkCommunicationModel.js";

export async function getFilterOptionsController(req, res) {
  try {
    const data = await getFilterOptionsService();
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error("getFilterOptionsController error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to load filter options" });
  }
}

export async function previewAudienceController(req, res) {
  try {
    const filters = req.body?.filters || {};
    const data = await previewAudienceService(filters);
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error("previewAudienceController error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to preview audience" });
  }
}

export async function sendTestBulkEmailController(req, res) {
  try {
    const { to, subject, bodyHtml, sampleRecipient } = req.body || {};
    if (!to || !subject || !bodyHtml) {
      return res.status(400).json({ success: false, message: "to, subject, and bodyHtml are required." });
    }
    const result = await sendTestBulkEmailService({ to, subject, bodyHtml, sampleRecipient });
    return res.status(200).json(result);
  } catch (error) {
    console.error("sendTestBulkEmailController error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to send test email" });
  }
}

export async function sendBulkCampaignController(req, res) {
  try {
    const { filters = {}, subject, bodyHtml, templateKey = null } = req.body || {};
    if (!subject || !bodyHtml) {
      return res.status(400).json({ success: false, message: "subject and bodyHtml are required." });
    }

    const createdBy = req.user?.email || req.user?.username || req.user?.user_id || "system";
    const result = await startBulkCampaignService({
      filters,
      subject,
      bodyHtml,
      templateKey,
      createdBy,
    });

    return res.status(202).json({
      success: true,
      message: `Bulk campaign queued for ${result.totalCount} recipients.`,
      ...result,
    });
  } catch (error) {
    console.error("sendBulkCampaignController error:", error);
    return res.status(400).json({ success: false, message: error.message || "Failed to start bulk campaign" });
  }
}

export async function listCampaignsController(req, res) {
  try {
    const page = req.query?.page || 1;
    const limit = req.query?.limit || 10;
    const search = req.query?.search || "";
    const result = await listCampaigns({ page, limit, search });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error("listCampaignsController error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to list campaigns" });
  }
}

export async function getCampaignDetailsController(req, res) {
  try {
    const { id } = req.params;
    const details = await getCampaignDetails(id);
    if (!details) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }
    return res.status(200).json({ success: true, ...details });
  } catch (error) {
    console.error("getCampaignDetailsController error:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to load campaign details" });
  }
}

export async function resendFailedCampaignController(req, res) {
  try {
    const { id } = req.params;
    const result = await resendFailedCampaignService(id);
    return res.status(202).json({
      success: true,
      message: `Retrying ${result.retryCount} failed recipient(s) for campaign ${id}.`,
      ...result,
    });
  } catch (error) {
    console.error("resendFailedCampaignController error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to resend failed recipients",
    });
  }
}
