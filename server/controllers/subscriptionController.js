import { getSubscriptions, addSubscription, getSubscriptionById, updateSubscriptionById, deleteSubscriptionById } from "../models/subscriptionModel.js";
import { getSubscriptionHistory, getSubscriptionHistoryCount } from "../models/subscriptionHistoryModel.js";
import { logActivity } from "../models/activityLogModel.js";
import { enqueueReminders, cancelPendingReminderJobs } from "../services/reminderService.js";
import { sendReminderEmail, previewReminderEmail } from "../services/emailService.js";
import { publishHelpdeskEvent } from '../services/webhookService.js';

// RESTful: POST /subscriptions
const createSubscription = async (req, res) => {
  try {
    const username = req.user?.username || null;
    const ipAddress = req.ip || null;
    const userId = req.user?.id || null;
    const result = await addSubscription(req.body, username, ipAddress);

    // Enqueue reminders if subscription has end_date
    try {
      await enqueueReminders(result.subId, userId);
    } catch (reminderError) {
      console.error('Error enqueueing reminders for new subscription:', reminderError);
      // Don't fail the subscription creation if reminder enqueueing fails
    }

    if (req.user && req.user.username) {
      await logActivity({ username: req.user.username, action: 'CREATE_SUBSCRIPTION', resourceType: 'Subscription', resourceId: result.subId, ipAddress: req.ip, details: req.body });
    }
    res.status(201).json({ message: "Subscription added successfully!", subId: result.subId });

    // Publish subscription.created event AFTER response (non-blocking, post-commit)
    const crmCustomerId = req.body.customer_id || req.body.customerId;
    if (crmCustomerId && result.subId) {
      // Fetch full subscription after creation to get all fields including services
      const newSub = await getSubscriptionById(result.subId).catch(() => null);
      publishHelpdeskEvent('subscription', 'subscription.created', String(crmCustomerId), String(result.subId), {
        crmSubscriptionId: String(result.subId),
        planName: req.body.domain_name || req.body.planName || 'Subscription Plan',
        status: req.body.status || 'ACTIVE',
        startDate: req.body.start_date || req.body.startDate || new Date().toISOString(),
        endDate: req.body.end_date || req.body.endDate || null,
        domainName: req.body.domain_name || req.body.domainName || null,
        services: newSub?.services || [],
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message || "An unexpected error occurred." });
  }
};

// GET /subscriptions
const getSubscriptionsController = async (req, res) => {
  try {
    const { searchType, search, sort, order, page = 1, statusFilter, soonDays, archivedOnly } = req.query;

    const limit = req.query.limit === 'all' ? 10000 : (parseInt(req.query.limit, 10) || 10);
    const { dataArray, totalCount } = await getSubscriptions({
      searchType,
      search,
      sort,
      order,
      page: parseInt(page, 10),
      limit,
      statusFilter,
      soonDays: soonDays ? parseInt(soonDays, 10) : 30,
      archivedOnly: archivedOnly === 'true' || archivedOnly === true
    });

    const totalPages = Math.ceil((totalCount || 0) / limit);
    res.set('x-total-count', totalCount || 0);

    res.status(200).json({
      dataArray: dataArray || [],
      currentPage: parseInt(page, 10),
      totalPages,
      totalCount: totalCount || 0
    });
  } catch (error) {
    console.error("Error in getSubscriptionsController:", error.message);
    if (error.message.includes("Invalid")) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Failed to retrieve subscriptions. Please try again later." });
  }
};

// GET /subscriptions/:id
const getSubscriptionByIdController = async (req, res) => {
  try {
    const { id } = req.params;
    const sub = await getSubscriptionById(id);
    if (!sub) return res.status(404).json({ error: 'Subscription not found' });
    res.status(200).json({ subscription: sub });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
};

// PUT /subscriptions/:id
const updateSubscriptionController = async (req, res) => {
  try {
    const { id } = req.params;
    const username = req.user?.username || null;
    const ipAddress = req.ip || null;
    const userId = req.user?.id || null;

    // Check if end_date or reminder_policy_id is being updated
    const needsRequeue = req.body.end_date !== undefined || req.body.reminder_policy_id !== undefined;

    // Fetch subscription BEFORE update for customer ID
    const subBefore = await getSubscriptionById(id).catch(() => null);

    if (needsRequeue) {
      // Cancel existing pending jobs
      try {
        await cancelPendingReminderJobs(id);
      } catch (cancelError) {
        console.error('Error cancelling pending reminder jobs:', cancelError);
      }
    }

    await updateSubscriptionById(id, req.body, username, ipAddress);

    // Re-enqueue reminders if end_date or reminder_policy_id changed
    if (needsRequeue) {
      try {
        await enqueueReminders(id, userId);
      } catch (reminderError) {
        console.error('Error re-enqueueing reminders after update:', reminderError);
        // Don't fail the update if reminder enqueueing fails
      }
    }

    if (req.user && req.user.username) {
      await logActivity({ username: req.user.username, action: 'UPDATE_SUBSCRIPTION', resourceType: 'Subscription', resourceId: id, ipAddress: req.ip, details: req.body });
    }
    res.status(200).json({ message: 'Subscription updated successfully' });

    // Publish subscription event AFTER response (non-blocking, post-commit)
    const crmCustomerId = subBefore?.customer_id || req.body.customer_id;
    if (crmCustomerId) {
      const statusUpper = (req.body.status || subBefore?.status || '').toUpperCase();
      const isCancelled = statusUpper === 'CANCELLED' || statusUpper === 'CANCELED';
      const eventType = isCancelled ? 'subscription.cancelled' : 'subscription.updated';
      const updatedSub = await getSubscriptionById(id).catch(() => null);
      publishHelpdeskEvent('subscription', eventType, String(crmCustomerId), String(id), {
        crmSubscriptionId: String(id),
        planName: req.body.domain_name || subBefore?.domain_name || 'Subscription Plan',
        status: req.body.status || subBefore?.status || 'ACTIVE',
        startDate: req.body.start_date || subBefore?.start_date || new Date().toISOString(),
        endDate: req.body.end_date !== undefined ? req.body.end_date : (subBefore?.end_date || null),
        domainName: req.body.domain_name || subBefore?.domain_name || null,
        services: updatedSub?.services || [],
      });
    }
  } catch (e) {
    res.status(500).json({ error: e.message || 'Update failed' });
  }
};

// DELETE /subscriptions/:id
const deleteSubscriptionController = async (req, res) => {
  try {
    const { id } = req.params;
    // Fetch before delete to capture customer ID
    const subBefore = await getSubscriptionById(id).catch(() => null);
    const ok = await deleteSubscriptionById(id);
    if (!ok) return res.status(404).json({ error: 'Subscription not found' });
    if (req.user && req.user.username) {
      await logActivity({ username: req.user.username, action: 'DELETE_SUBSCRIPTION', resourceType: 'Subscription', resourceId: id, ipAddress: req.ip });
    }
    res.status(200).json({ message: 'Subscription deleted successfully' });

    // Publish subscription.deleted event AFTER response (non-blocking, post-commit)
    const crmCustomerId = subBefore?.customer_id;
    if (crmCustomerId) {
      publishHelpdeskEvent('subscription', 'subscription.deleted', String(crmCustomerId), String(id), {
        crmSubscriptionId: String(id),
        domainName: subBefore?.domain_name || null,
      });
    }
  } catch (e) {
    res.status(500).json({ error: 'Delete failed' });
  }
};

// Preview reminder email for a subscription
const previewReminderController = async (req, res) => {
  try {
    const { id } = req.params;
    const { templateKey = 'renewal_reminder' } = req.body || {};

    const preview = await previewReminderEmail(id, templateKey);
    return res.status(200).json(preview);
  } catch (error) {
    console.error('Error previewing reminder:', error);
    return res.status(500).json({
      error: error.message || 'Failed to preview reminder email',
      success: false
    });
  }
};

// Send reminder email instantly for a subscription
const sendReminderController = async (req, res) => {
  try {
    const { id } = req.params;
    const { templateKey = 'renewal_reminder', to, subject, html } = req.body || {};

    // Send the email immediately
    const result = await sendReminderEmail(id, templateKey, new Date(), {
      isManual: true,
      userId: req.user?.id || null,
      to,
      customSubject: subject,
      customHtml: html
    });

    if (!result.success) {
      return res.status(500).json({
        error: result.error || 'Failed to send reminder email',
        success: false
      });
    }

    // Log the activity
    if (req.user && req.user.username) {
      await logActivity({
        username: req.user.username,
        action: 'SEND_REMINDER',
        resourceType: 'Subscription',
        resourceId: id,
        ipAddress: req.ip,
        details: { templateKey, providerId: result.providerId }
      });
    }

    return res.status(200).json({
      message: 'Reminder sent successfully!',
      success: true,
      providerId: result.providerId
    });
  } catch (error) {
    console.error('Error sending reminder:', error);
    return res.status(500).json({
      error: error.message || 'Failed to send reminder.',
      success: false
    });
  }
};

// GET /subscriptions/:id/history
const getSubscriptionHistoryController = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [history, totalCount] = await Promise.all([
      getSubscriptionHistory(id, { limit: parseInt(limit, 10), offset }),
      getSubscriptionHistoryCount(id)
    ]);

    res.status(200).json({
      success: true,
      data: {
        history: history || [],
        count: totalCount || 0
      }
    });
  } catch (error) {
    console.error("Error in getSubscriptionHistoryController:", error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch subscription history'
    });
  }
};

export {
  getSubscriptionsController,
  createSubscription,
  getSubscriptionByIdController,
  updateSubscriptionController,
  deleteSubscriptionController,
  sendReminderController,
  previewReminderController,
  getSubscriptionHistoryController
};
