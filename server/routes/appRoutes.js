import {
    getCategories as getGoalCategoriesCtrl,
    postCategory as postGoalCategoryCtrl,
    putCategory as putGoalCategoryCtrl,
    removeCategory as deleteGoalCategoryCtrl,
    getImpacts as getGoalImpactsCtrl,
    postImpact as postGoalImpactCtrl,
    putImpact as putGoalImpactCtrl,
    removeImpact as deleteGoalImpactCtrl,
    getStatuses as getGoalStatusesCtrl,
    postStatus as postGoalStatusCtrl,
    putStatus as putGoalStatusCtrl,
    removeStatus as deleteGoalStatusCtrl
} from '../controllers/goalMasterController.js';
import {
    getGoalsList,
    getSingleGoal,
    postGoal,
    putGoal,
    patchProgress,
    patchStatus,
    removeGoal,
    getDashboardStats,
    getActivityLogs as getGoalActivityLogsCtrl,
    uploadAttachment as uploadGoalAttachmentCtrl,
    removeAttachment as deleteGoalAttachmentCtrl,
    postComment as postGoalCommentCtrl,
    exportGoalsReport,
    triggerDailyGoalRemindersCtrl
} from '../controllers/goalController.js';
import { uploadGoalAttachmentMiddleware, uploadTaskAttachmentMiddleware, uploadUserAvatar } from '../middlewares/uploadMiddleware.js';
import {
    getTasksController,
    getTaskStatsController,
    getTaskAnalyticsController,
    getManageableUsersController,
    getTaskByIdController,
    createTaskController,
    updateTaskController,
    changeTaskStatusController,
    reassignTaskController,
    deleteTaskController,
    addChecklistController,
    updateChecklistController,
    deleteChecklistController,
    addCommentController,
    uploadTaskAttachmentController,
    downloadTaskAttachmentController,
    deleteTaskAttachmentController,
    getTaskCategoriesController,
    triggerDailyTaskDigestController
} from '../controllers/taskController.js';
import {
    getPaymentsLedgerController,
    getSubscriptionCyclesController,
    recordOfflinePaymentController
} from '../controllers/paymentController.js';
import {
    getVisitsController,
    getCalendarVisitsController,
    getVisitStatsController,
    getCvrUsersController,
    getCustomerVisitHistoryController,
    getVisitByIdController,
    createVisitController,
    updateVisitController,
    documentVisitController,
    deleteVisitController,
    addFindingController,
    updateFindingController,
    deleteFindingController,
    promoteFindingToOpportunityController,
    getFollowUpActionsController,
    addFollowUpActionController,
    updateFollowUpActionController,
    deleteFollowUpActionController
} from '../controllers/cvrController.js';
import express from 'express';

import { isAuthenticated, authorize } from '../middlewares/auth.js';
import { validateLogin, logoutUser } from '../controllers/loginController.js';

import { createCustomer, updateCustomerDetails, fetchAllCustomers, fetchAllCustomerDetails, customerDetailsByID, importCustomers, addCustomerContactController, searchByPhoneController } from '../controllers/customerController.js';
import { helpdeskAuth } from '../middlewares/helpdeskAuth.js';
import { getCustomers, getCustomerDetails, getCustomerDomains, getCustomerSubscriptions, getCustomerServices, getCustomerSummary } from '../controllers/helpdeskController.js';
import { handleCrmEvent, getCrmSyncLogs } from '../controllers/crmWebhookController.js';
import { getCrmDomains, getCrmServices, getCrmSubscriptions } from '../controllers/crmMockController.js';
import { getSettings as getHelpdeskSettings, updateSettings as updateHelpdeskSettings, testConnection as testHelpdeskConnection, getWebhookHistory, getWebhookEventLogs } from '../controllers/helpdeskSettingsController.js';
import { getPaymentTerms, getPaymentTerm, createPaymentTerm, updatePaymentTermById, deletePaymentTermById, setDefaultPaymentTerm } from '../controllers/paymentTermsController.js';
import { createDomain, updateDomainDetails, fetchAllDomains, domainDetailsByID, deleteDomainById, importDomains, getDomainDetailsForDcr } from '../controllers/domainController.js';
import { createDcr, getDcrList, getDcrById, updateDcr, deleteDcr, getWeekMeta, getDcrStats, getUserDcrStats, getDcrUsers, getDcrDetailedReport } from '../controllers/dcrController.js';
import { createContact, getContacts, getContactById, updateContact, deleteContact, createContactFromDcrController, getContactByIdController } from '../controllers/contactController.js';
import { createServiceController, getAllServicesController, getServiceByIdController, updateServiceController, deleteServiceController } from '../controllers/serviceController.js';
import { createVendorController, getAllVendorsController, getVendorByIdController, updateVendorController, deleteVendorController } from "../controllers/vendorController.js";
import { createItemGroupController, getAllItemGroupsController, getItemGroupByIdController, updateItemGroupController, deleteItemGroupController } from "../controllers/itemGroupController.js";
import { getSubscriptionsController, createSubscription, getSubscriptionByIdController, updateSubscriptionController, deleteSubscriptionController, sendReminderController, previewReminderController, getSubscriptionHistoryController } from '../controllers/subscriptionController.js';
import { renewSubscriptionController, previewRenewalEmailController, archiveSubscriptionController, unarchiveSubscriptionController, enqueueRemindersController } from '../controllers/subscriptionReminderController.js';
import { listReminderPoliciesController, getReminderPolicyController, createReminderPolicyController, updateReminderPolicyController, deleteReminderPolicyController } from '../controllers/reminderPolicyController.js';
import { listEmailTemplatesController, getEmailTemplateController, upsertEmailTemplateController, updateEmailTemplateController, deleteEmailTemplateController, previewEmailTemplateController } from '../controllers/emailTemplateController.js';
import { getFilterOptionsController, previewAudienceController, sendTestBulkEmailController, sendBulkCampaignController, listCampaignsController, getCampaignDetailsController, resendFailedCampaignController } from '../controllers/bulkCommunicationController.js';
import { listNotificationLogsController, getNotificationLogController } from '../controllers/notificationLogController.js';
import { listEmailLogsController, getEmailLogController, resendEmailLogController } from '../controllers/emailLogController.js';
import { getAllTaxes, getTaxByIdController, createTax, editTax, deleteTax, getDefaultTaxPref, setDefaultTaxPref, getAllActiveTaxRates, getAllTaxGroupsController, getTaxGroupByIdController, createTaxGroupController, updateTaxGroupController, deleteTaxGroupController, getDefaultTaxPreferencesController, setDefaultTaxPreferencesController } from '../controllers/taxController.js';
import { getGSTSettingsController, updateGSTSettingsController } from '../controllers/gstSettingsController.js';
import { getallUsers, getUser, createUserController, updateUserController, deleteUserController, uploadUserAvatarController, deleteUserAvatarController } from '../controllers/userController.js';
import { getLogs } from '../controllers/activityLogController.js';
import { listRolesController, createRoleController, updateRoleController, deleteRoleController, assignPermissionsController, listPermissionsController, getUsersByRoleController } from '../controllers/rbacController.js';
import { getUserOverridesController, setUserOverrideController, removeUserOverrideController, removeAllUserOverridesController, batchSetUserOverridesController, getUsersWithOverridesController } from '../controllers/userPermissionOverrideController.js';
import {
    getDashboardController,
    getRenewalsController,
    getExpiredServicesController,
    getBirthdaysController,
    getRevenueTrendController,
    getRevenueBreakdownController,
    getDashboardConfigController,
    getAdminTabsController,
    getAdminWidgetsController,
    updateRoleTabsController,
    updateRoleWidgetsController,
    getTimeTrackingStatsController,
    getProductivityTrendController,
    getUserTimeStatsController
} from '../controllers/dashboardController.js';
import {
    getAllBirthdaysController,
    getUpcomingBirthdaysController,
    getBirthdayByIdController,
    saveBirthdayController,
    deleteBirthdayController,
    syncBirthdaysController,
    sendManualBirthdayWishController,
    searchPeopleController
} from '../controllers/birthdayController.js';
import {
    getAdminSettings as getBirthdayAdminSettings,
    updateAdminSettings as updateBirthdayAdminSettings,
    getTodayTeamBirthdays
} from '../controllers/birthdayExperienceController.js';
import {
    listToolsController,
    listAllToolsController,
    getToolController,
    createToolController,
    updateToolController,
    deleteToolController,
    previewUrlController
} from '../controllers/quickToolsController.js';
import { PERMISSIONS } from '../constants/permissions.js';
import {
    getBackupConfigurations,
    getBackupConfiguration,
    createBackupConfig,
    updateBackupConfig,
    deleteBackupConfig,
    triggerBackupManual,
    getBackupHistory,
    getBackupHistoryEntry,
    downloadBackup,
    restoreFromBackup
} from '../controllers/backupController.js';
import {
    createCategoryController,
    getCategoriesController,
    updateCategoryController,
    deleteCategoryController,
    createArticleFromDCRController,
    createArticleController,
    getArticlesController,
    getArticleByIdController,
    getArticleBySlugController,
    updateArticleController,
    deleteArticleController,
    getArticleVersionsController,
    getAllTagsController,
    // New controllers for security & SEO
    getPublicArticleBySlugController,
    recordArticleReadController,
    getArticleAnalyticsController,
    updateArticleSEOController,
    getArticleSEOController,
    generateSitemapController,
    getSecurityEventsController
} from '../controllers/kbController.js';

import {
    uploadArticleImageController,
    getArticleImagesController,
    deleteArticleImageController,
    setFeaturedImageController,
    reorderImagesController
} from '../controllers/kbImageController.js';

import { uploadKBImage } from '../middlewares/uploadMiddleware.js';
import { createRateLimiter } from '../middlewares/rateLimiter.js';
import {
    setSecurityHeaders,
    configureCORS,
    validateSlug,
    logPublicAccess,
    publicErrorHandler
} from '../middlewares/publicSecurity.js';
import {
    createOpportunityController,
    updateOpportunityController,
    getAllOpportunitiesController,
    getOpportunityByIdController,
    deleteOpportunityController,
    getOpportunityStatusesController,
    createStatusController,
    updateStatusController,
    deleteStatusController,
    getOpportunityDetailedReport
} from '../controllers/opportunityController.js';
import { getPreference, updatePreference } from '../controllers/userPreferencesController.js';
import {
    getAssetTypesController,
    createAssetTypeController,
    updateAssetTypeController,
    deleteAssetTypeController,
    getCategoriesController as getAssetCategoriesController,
    createCategoryController as createAssetCategoryController,
    updateCategoryController as updateAssetCategoryController,
    deleteCategoryController as deleteAssetCategoryController,
    getAllAssetsController,
    getAssetByIdController,
    createAssetController,
    updateAssetController,
    deleteAssetController,
    assignAssetController,
    unassignAssetController,
    restoreAssetController,
    getAssetHistoryController,
    getAssetStatsController
} from '../controllers/assetController.js';
import {
    createTeamController,
    getAllTeamsController,
    getTeamByIdController,
    updateTeamController,
    deleteTeamController,
    assignUserToTeamController,
    removeUserFromTeamController,
    getUserTeamsController,
    getTeamMembersController,
    getTeamStatsController
} from '../controllers/teamsController.js';
import {
    createTimeEntryController,
    updateTimeEntryController,
    deleteTimeEntryController,
    getTimeEntriesController,
    getTimeEntryByIdController,
    startTimerController,
    stopTimerController,
    getActiveTimerController,
    getTimeReportsController,
    getAllTimeEntriesController
} from '../controllers/timeTrackingController.js';
import {
    createProjectController,
    updateProjectController,
    deleteProjectController,
    getAllProjectsController,
    getProjectByIdController,
    getProjectStatsController
} from '../controllers/projectsController.js';
import {
    createCategoryController as createTimeTrackingCategoryController,
    updateCategoryController as updateTimeTrackingCategoryController,
    deleteCategoryController as deleteTimeTrackingCategoryController,
    getAllCategoriesController,
    getCategoryByIdController as getTimeTrackingCategoryByIdController,
    getCategoryStatsController
} from '../controllers/categoriesController.js';
import {
    getDetailedReportsController,
    exportEntriesController
} from '../controllers/reportsController.js';
import {
    exportInsightsController,
    getExportStatusController,
    downloadExportController
} from '../controllers/exportController.js';
import {
    resolveNumberController,
    logCallController,
    getCallLogsController
} from '../controllers/callLogController.js';
import {
    getDirectoryController,
    lookupNumberController,
    syncDirectoryController
} from '../controllers/directoryController.js';
import {
    getTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    getPeriods,
    createPeriod,
    activatePeriod,
    closePeriod,
    getMyActiveAppraisal,
    saveMyAppraisal,
    getTeamAppraisals,
    reviewAppraisal,
    deleteAppraisal,
    deletePeriod
} from '../controllers/appraisalController.js';
import {
    getLeaveTypesController,
    applyLeaveController,
    getMyLeavesController,
    getAllLeavesController,
    actionLeaveController,
    getMyBalancesController,
    getHolidaysController,
    createLeaveTypeController,
    updateLeaveTypeController,
    deleteLeaveTypeController,
    createHolidayController,
    updateHolidayController,
    deleteHolidayController,
    getPendingCountsController,
    getPermissionSettingsController,
    updatePermissionSettingsController,
    getAllUserBalancesController,
    adjustUserBalanceController,
    copyHolidaysNextYearController,
    getActiveHolidayThemeController
} from '../controllers/leaveController.js';
import {
    applyPermissionController,
    getMyPermissionsController,
    getAllPermissionsController,
    actionPermissionController
} from '../controllers/permissionRequestController.js';
// Reports 360 removed
import {
    triggerTestEmail,
    triggerDcrReport,
    triggerTimeTrackingReport,
    triggerWeeklyProductHoursReport,
    triggerMonthlyProductHoursReport,
    getSystemInfo
} from '../controllers/developerController.js';
import { getPublicQuote } from '../controllers/quoteController.js';

const router = express.Router();

// Health check route
router.get('/health', (req, res) => {
    res.status(200).json({ message: 'Server is running' });
});

// Public Quote & Holiday Theme for login / branding
router.get('/public/quote', getPublicQuote);
router.get('/public/holiday-theme', getActiveHolidayThemeController);

// Login/Logout
router.post('/login/user', validateLogin);
router.post('/logout', isAuthenticated, logoutUser);

// Customers
router.post('/create-customer', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_CREATE), createCustomer);
router.get('/all-customers', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_VIEW), fetchAllCustomers);
router.get('/customer/:cid', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_VIEW), customerDetailsByID);
router.get('/all-customer-details', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_VIEW), fetchAllCustomerDetails);
router.put('/update-customer/:cid', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_UPDATE), updateCustomerDetails);
router.post('/import-customers', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_CREATE), importCustomers);
router.post('/customer/:cid/contacts', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_UPDATE), addCustomerContactController);
router.get('/customers/search-by-phone', isAuthenticated, authorize(PERMISSIONS.CUSTOMERS_VIEW), searchByPhoneController);

// Helpdesk Integration Core APIs (Secured by API Key/HMAC Signature Middleware)
router.get('/helpdesk/customers', helpdeskAuth, getCustomers);
router.get('/helpdesk/customers/:customerId', helpdeskAuth, getCustomerDetails);
router.get('/helpdesk/customers/:customerId/domains', helpdeskAuth, getCustomerDomains);
router.get('/helpdesk/customers/:customerId/subscriptions', helpdeskAuth, getCustomerSubscriptions);
router.get('/helpdesk/customers/:customerId/services', helpdeskAuth, getCustomerServices);
router.get('/helpdesk/customers/:customerId/summary', helpdeskAuth, getCustomerSummary);

// Helpdesk Admin Integration Settings APIs (Secured by Session Authentication)
router.get('/admin/helpdesk/settings', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getHelpdeskSettings);
router.put('/admin/helpdesk/settings', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), updateHelpdeskSettings);
router.post('/admin/helpdesk/settings/test-connection', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), testHelpdeskConnection);
router.get('/admin/helpdesk/events', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getWebhookHistory);
router.get('/admin/helpdesk/events/:eventId/logs', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getWebhookEventLogs);
router.get('/admin/helpdesk/crm-logs', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getCrmSyncLogs);

// Real-time CRM Event Consumer endpoint
router.post('/integrations/crm/events', helpdeskAuth, handleCrmEvent);

// Mock CRM API Endpoints
router.get('/crm/customers/:customerId/domains', getCrmDomains);
router.get('/crm/customers/:customerId/services', getCrmServices);
router.get('/crm/customers/:customerId/subscriptions', getCrmSubscriptions);

// Mock Helpdesk Endpoints (For Local Integration Verification)
router.post('/integrations/crm/customer-event', async (req, res) => {
    try {
        console.log("=== [Mock Helpdesk] Received Webhook Event ===");
        console.log("Headers:", req.headers);
        console.log("Payload:", JSON.stringify(req.body, null, 2));
        return res.status(200).json({ success: true, message: "Mock Helpdesk received event successfully!" });
    } catch (e) {
        console.error("Mock Helpdesk error:", e);
        return res.status(500).json({ success: false, error: e.message });
    }
});

// Payment Terms
router.get('/payment-terms', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getPaymentTerms);
router.get('/payment-terms/:id', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), getPaymentTerm);
router.post('/payment-terms', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), createPaymentTerm);
router.put('/payment-terms/:id', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), updatePaymentTermById);
router.delete('/payment-terms/:id', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), deletePaymentTermById);
router.put('/payment-terms/:id/default', isAuthenticated, authorize(PERMISSIONS.SETTINGS_MANAGE), setDefaultPaymentTerm)

// Domain
router.post('/create-domain', isAuthenticated, authorize(PERMISSIONS.DOMAINS_CREATE), createDomain);
router.put('/update-domain/:did', isAuthenticated, authorize(PERMISSIONS.DOMAINS_UPDATE), updateDomainDetails);
router.get('/all-domains', isAuthenticated, authorize(PERMISSIONS.DOMAINS_VIEW), fetchAllDomains);
router.get('/domain/:did', isAuthenticated, authorize(PERMISSIONS.DOMAINS_VIEW), domainDetailsByID);
router.post('/import-domains', isAuthenticated, authorize(PERMISSIONS.DOMAINS_CREATE), importDomains);
router.get('/domains/:id/details', isAuthenticated, authorize(PERMISSIONS.DOMAINS_VIEW), getDomainDetailsForDcr);
router.delete('/domain/:did', isAuthenticated, authorize(PERMISSIONS.DOMAINS_DELETE), deleteDomainById);

// Services
router.get('/all-services', isAuthenticated, authorize(PERMISSIONS.SERVICES_VIEW), getAllServicesController);
router.post('/create-service', isAuthenticated, authorize(PERMISSIONS.SERVICES_CREATE), createServiceController);
router.get('/service/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_VIEW), getServiceByIdController);
router.put('/update-service/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_UPDATE), updateServiceController);
router.delete('/delete-service/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_DELETE), deleteServiceController);

// Vendors
router.post('/create-vendor', isAuthenticated, authorize(PERMISSIONS.VENDORS_CREATE), createVendorController);
router.get('/get-vendor/:id', isAuthenticated, authorize(PERMISSIONS.VENDORS_VIEW), getVendorByIdController);
router.get('/all-vendors', isAuthenticated, authorize(PERMISSIONS.VENDORS_VIEW), getAllVendorsController);
router.put('/update-vendor/:id', isAuthenticated, authorize(PERMISSIONS.VENDORS_UPDATE), updateVendorController);
router.delete('/delete-vendor/:id', isAuthenticated, authorize(PERMISSIONS.VENDORS_DELETE), deleteVendorController);

// Item Groups
router.post('/create-item-group', isAuthenticated, authorize(PERMISSIONS.SERVICES_CREATE), createItemGroupController);
router.get('/get-item-group/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_VIEW), getItemGroupByIdController);
router.get('/all-item-groups', isAuthenticated, authorize(PERMISSIONS.SERVICES_VIEW), getAllItemGroupsController);
router.put('/update-item-group/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_UPDATE), updateItemGroupController);
router.delete('/delete-item-group/:id', isAuthenticated, authorize(PERMISSIONS.SERVICES_DELETE), deleteItemGroupController);

// Subscriptions
router.post('/subscription/:id/reminder', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_SEND_REMINDER), sendReminderController);
router.post('/subscriptions/:id/reminder', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_SEND_REMINDER), sendReminderController);
router.post('/subscription/:id/reminder-preview', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), previewReminderController);
router.post('/subscriptions/:id/reminder-preview', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), previewReminderController);
router.get('/subscriptions', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), getSubscriptionsController);
router.post('/subscriptions', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_CREATE), createSubscription);
router.get('/subscriptions/:id', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), getSubscriptionByIdController);
router.get('/subscriptions/:id/history', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), getSubscriptionHistoryController);
router.put('/subscriptions/:id', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_UPDATE), updateSubscriptionController);
router.delete('/subscriptions/:id', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_DELETE), deleteSubscriptionController);
router.post('/subscriptions/:id/renew', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_UPDATE), renewSubscriptionController);
router.post('/subscriptions/:id/renewal-preview', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), previewRenewalEmailController);
router.post('/subscription/:id/renew', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_UPDATE), renewSubscriptionController);
router.post('/subscriptions/:id/archive', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_UPDATE), archiveSubscriptionController);
router.post('/subscriptions/:id/unarchive', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_UPDATE), unarchiveSubscriptionController);
router.post('/subscriptions/:id/enqueue-reminders', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_SEND_REMINDER), enqueueRemindersController);

// Reminder Policies
router.get('/reminder-policies', isAuthenticated, authorize(PERMISSIONS.REMINDER_POLICIES_VIEW), listReminderPoliciesController);
router.get('/reminder-policies/:id', isAuthenticated, authorize(PERMISSIONS.REMINDER_POLICIES_VIEW), getReminderPolicyController);
router.post('/reminder-policies', isAuthenticated, authorize(PERMISSIONS.REMINDER_POLICIES_CREATE), createReminderPolicyController);
router.put('/reminder-policies/:id', isAuthenticated, authorize(PERMISSIONS.REMINDER_POLICIES_UPDATE), updateReminderPolicyController);
router.delete('/reminder-policies/:id', isAuthenticated, authorize(PERMISSIONS.REMINDER_POLICIES_DELETE), deleteReminderPolicyController);

// Email Templates
router.get('/email-templates', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_VIEW), listEmailTemplatesController);
router.post('/email-templates/preview', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_VIEW), previewEmailTemplateController);
router.get('/email-templates/:id', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_VIEW), getEmailTemplateController);
router.post('/email-templates', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_CREATE), upsertEmailTemplateController);
router.put('/email-templates/:id', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_UPDATE), updateEmailTemplateController);
router.delete('/email-templates/:id', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_DELETE), deleteEmailTemplateController);
router.post('/email-templates/:id/preview', isAuthenticated, authorize(PERMISSIONS.EMAIL_TEMPLATES_VIEW), previewEmailTemplateController);

// Notification Logs (legacy)
router.get('/notification-logs', isAuthenticated, authorize(PERMISSIONS.NOTIFICATION_LOGS_VIEW), listNotificationLogsController);
router.get('/notification-logs/:id', isAuthenticated, authorize(PERMISSIONS.NOTIFICATION_LOGS_VIEW), getNotificationLogController);

// Email Logs
router.get('/email-logs', isAuthenticated, authorize(PERMISSIONS.NOTIFICATION_LOGS_VIEW), listEmailLogsController);
router.get('/email-logs/:id', isAuthenticated, authorize(PERMISSIONS.NOTIFICATION_LOGS_VIEW), getEmailLogController);
router.post('/email-logs/:id/resend', isAuthenticated, authorize(PERMISSIONS.NOTIFICATION_LOGS_VIEW), resendEmailLogController);

// Taxes Rates
router.get('/all-taxes', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getAllTaxes);
router.get('/tax/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getTaxByIdController);
router.post('/add-tax', isAuthenticated, authorize(PERMISSIONS.TAXES_CREATE), createTax);
router.put('/edit-tax/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_UPDATE), editTax);
router.delete('/delete-tax/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_DELETE), deleteTax);
router.get('/default-tax-preference', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getDefaultTaxPref);
router.post('/set-default-tax-preference', isAuthenticated, authorize(PERMISSIONS.TAXES_CONFIGURE), setDefaultTaxPref);
router.get('/tax-rates', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getAllActiveTaxRates);

// Tax Groups
router.get('/tax-groups', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getAllTaxGroupsController);
router.get('/tax-groups/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getTaxGroupByIdController);
router.post('/tax-groups', isAuthenticated, authorize(PERMISSIONS.TAXES_CREATE), createTaxGroupController);
router.put('/tax-groups/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_UPDATE), updateTaxGroupController);
router.delete('/tax-groups/:id', isAuthenticated, authorize(PERMISSIONS.TAXES_DELETE), deleteTaxGroupController);

// New default intra/inter preferences
router.get('/default-tax-preferences', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getDefaultTaxPreferencesController);
router.post('/default-tax-preferences', isAuthenticated, authorize(PERMISSIONS.TAXES_CONFIGURE), setDefaultTaxPreferencesController);

// GST Settings
router.get('/get-gst-settings', isAuthenticated, authorize(PERMISSIONS.TAXES_VIEW), getGSTSettingsController);
router.put('/update-gst-settings', isAuthenticated, authorize(PERMISSIONS.TAXES_CONFIGURE), updateGSTSettingsController);

// User Management
router.get('/users', isAuthenticated, authorize(PERMISSIONS.USERS_VIEW), getallUsers);
router.get('/all-users', isAuthenticated, authorize(PERMISSIONS.USERS_VIEW), getallUsers); // Alias for compatibility
// Allow self-view without USERS_VIEW permission (handled in controller)
router.get('/users/:username', isAuthenticated, getUser);
router.post('/users', isAuthenticated, authorize([PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_ASSIGN_ROLES]), createUserController);
// Allow self-updates without USERS_UPDATE permission (handled in controller)
router.put('/users/:username', isAuthenticated, updateUserController);
router.delete('/users/:username', isAuthenticated, authorize(PERMISSIONS.USERS_DELETE), deleteUserController);
router.post('/users/:username/avatar', isAuthenticated, (req, res, next) => {
    uploadUserAvatar.single('avatar')(req, res, (err) => {
        if (err) {
            const msg = err.code === 'LIMIT_FILE_SIZE'
                ? 'Image must be 5MB or smaller.'
                : (err.message || 'Invalid image upload.');
            return res.status(400).json({ error: msg });
        }
        next();
    });
}, uploadUserAvatarController);
router.delete('/users/:username/avatar', isAuthenticated, deleteUserAvatarController);

// Activity Logs (admin only)
router.get('/activity-logs', isAuthenticated, authorize(PERMISSIONS.ACTIVITY_LOGS_VIEW), getLogs);

// Developer Controls (Superadmin only)
router.post('/admin/dev/test-email', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), triggerTestEmail);
router.post('/admin/dev/trigger-dcr', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), triggerDcrReport);
router.post('/admin/dev/trigger-time-tracking', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), triggerTimeTrackingReport);
router.post('/admin/dev/trigger-weekly-product-hours', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), triggerWeeklyProductHoursReport);
router.post('/admin/dev/trigger-monthly-product-hours', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), triggerMonthlyProductHoursReport);
router.get('/admin/dev/system-info', isAuthenticated, authorize(PERMISSIONS.DEVELOPER_CONTROLS), getSystemInfo);

// RBAC Management
router.get('/rbac/roles', isAuthenticated, authorize(PERMISSIONS.ROLES_VIEW), listRolesController);
router.post('/rbac/roles', isAuthenticated, authorize(PERMISSIONS.ROLES_CREATE), createRoleController);
router.get('/rbac/roles/:roleId/users', isAuthenticated, authorize(PERMISSIONS.ROLES_VIEW), getUsersByRoleController);
router.put('/rbac/roles/:roleId', isAuthenticated, authorize(PERMISSIONS.ROLES_UPDATE), updateRoleController);
router.delete('/rbac/roles/:roleId', isAuthenticated, authorize(PERMISSIONS.ROLES_DELETE), deleteRoleController);
router.put('/rbac/roles/:roleId/permissions', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), assignPermissionsController);
router.get('/rbac/permissions', isAuthenticated, authorize(PERMISSIONS.ROLES_VIEW), listPermissionsController);

// User Permission Overrides
router.get('/users/:username/permission-overrides', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), getUserOverridesController);
router.post('/users/:username/permission-overrides', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), batchSetUserOverridesController);
router.put('/users/:username/permission-overrides/:permissionId', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), setUserOverrideController);
router.delete('/users/:username/permission-overrides/:permissionId', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), removeUserOverrideController);
router.delete('/users/:username/permission-overrides', isAuthenticated, authorize(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS), removeAllUserOverridesController);
router.get('/users-with-overrides', isAuthenticated, authorize(PERMISSIONS.ROLES_VIEW), getUsersWithOverridesController);

// Dashboard
router.get('/dashboard', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getDashboardController);
router.get('/dashboard/config', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getDashboardConfigController);
router.get('/dashboard/renewals', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), getRenewalsController);
router.get('/dashboard/expired-services', isAuthenticated, authorize(PERMISSIONS.SUBSCRIPTIONS_VIEW), getExpiredServicesController);
router.get('/dashboard/birthdays', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getBirthdaysController);
router.get('/dashboard/revenue-trend', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getRevenueTrendController);
router.get('/dashboard/revenue-breakdown', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getRevenueBreakdownController);

// Dashboard Admin (RBAC)
router.get('/dashboard/admin/tabs', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_CONFIGURE), getAdminTabsController);
router.get('/dashboard/admin/widgets', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_CONFIGURE), getAdminWidgetsController);
router.put('/dashboard/admin/role/:roleId/tabs', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_CONFIGURE), updateRoleTabsController);
router.put('/dashboard/admin/role/:roleId/widgets', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_CONFIGURE), updateRoleWidgetsController);

// Dashboard Time Tracking Analytics
router.get('/dashboard/time-tracking/stats', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getTimeTrackingStatsController);
router.get('/dashboard/time-tracking/productivity-trend', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getProductivityTrendController);
router.get('/dashboard/time-tracking/user-stats/:userId', isAuthenticated, authorize(PERMISSIONS.DASHBOARD_VIEW), getUserTimeStatsController);

// Quick Tools
router.get('/quick-tools', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_VIEW), listToolsController);
router.get('/quick-tools/all', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), listAllToolsController);
router.get('/quick-tools/:id', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), getToolController);
router.post('/quick-tools', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), createToolController);
router.put('/quick-tools/:id', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), updateToolController);
router.delete('/quick-tools/:id', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), deleteToolController);
router.post('/quick-tools/preview', isAuthenticated, authorize(PERMISSIONS.QUICK_TOOLS_MANAGE), previewUrlController);

// Birthdays Module
router.get('/birthdays', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_VIEW), getAllBirthdaysController);
router.get('/birthdays/search-people', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_VIEW), searchPeopleController);
router.get('/birthdays/upcoming', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_VIEW), getUpcomingBirthdaysController);
router.get('/birthdays/:id', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_VIEW), getBirthdayByIdController);
router.post('/birthdays', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_MANAGE), saveBirthdayController);
router.delete('/birthdays/:id', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_MANAGE), deleteBirthdayController);
router.post('/birthdays/sync', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_SYNC), syncBirthdaysController);
router.post('/birthdays/:id/wish', isAuthenticated, authorize(PERMISSIONS.BIRTHDAYS_MANAGE), sendManualBirthdayWishController);



// DCR (Daily Call Report)
router.post('/dcr', isAuthenticated, authorize(PERMISSIONS.DCR_CREATE), createDcr);
router.get('/dcr', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getDcrList);
router.get('/dcr/week-meta', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getWeekMeta);
router.get('/dcr/stats', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getDcrStats);
router.get('/dcr/user-stats', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getUserDcrStats);
router.get('/dcr/users', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getDcrUsers);
router.get('/dcr/detailed', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getDcrDetailedReport);
router.get('/dcr/:id', isAuthenticated, authorize(PERMISSIONS.DCR_VIEW), getDcrById);
router.put('/dcr/:id', isAuthenticated, authorize(PERMISSIONS.DCR_UPDATE), updateDcr);
router.delete('/dcr/:id', isAuthenticated, authorize(PERMISSIONS.DCR_DELETE), deleteDcr);



// Contacts
router.get('/contacts', isAuthenticated, authorize(PERMISSIONS.CONTACTS_VIEW), getContacts);
router.post('/contacts', isAuthenticated, authorize(PERMISSIONS.CONTACTS_CREATE), createContact);
router.get('/contacts/:id', isAuthenticated, authorize(PERMISSIONS.CONTACTS_VIEW), getContactById);
router.put('/contacts/:id', isAuthenticated, authorize(PERMISSIONS.CONTACTS_UPDATE), updateContact);
router.delete('/contacts/:id', isAuthenticated, authorize(PERMISSIONS.CONTACTS_DELETE), deleteContact);

// Contacts (DCR integration - keeping for compatibility)
router.post('/contacts/from-dcr', isAuthenticated, authorize(PERMISSIONS.DCR_CREATE), createContactFromDcrController);

// Backup System
router.get('/backups', isAuthenticated, authorize(PERMISSIONS.BACKUPS_VIEW), getBackupConfigurations);
router.get('/backups/:id', isAuthenticated, authorize(PERMISSIONS.BACKUPS_VIEW), getBackupConfiguration);
router.post('/backups', isAuthenticated, authorize(PERMISSIONS.BACKUPS_CREATE), createBackupConfig);
router.put('/backups/:id', isAuthenticated, authorize(PERMISSIONS.BACKUPS_UPDATE), updateBackupConfig);
router.delete('/backups/:id', isAuthenticated, authorize(PERMISSIONS.BACKUPS_DELETE), deleteBackupConfig);
router.post('/backups/:id/trigger', isAuthenticated, authorize(PERMISSIONS.BACKUPS_TRIGGER), triggerBackupManual);
router.get('/backups/:id/history', isAuthenticated, authorize(PERMISSIONS.BACKUPS_VIEW), getBackupHistory);
router.get('/backup-history', isAuthenticated, authorize(PERMISSIONS.BACKUPS_VIEW), getBackupHistory);
router.get('/backup-history/:id', isAuthenticated, authorize(PERMISSIONS.BACKUPS_VIEW), getBackupHistoryEntry);
router.get('/backup-history/:id/download', isAuthenticated, authorize(PERMISSIONS.BACKUPS_DOWNLOAD), downloadBackup);
router.post('/backup-history/:id/restore', isAuthenticated, authorize(PERMISSIONS.BACKUPS_RESTORE), restoreFromBackup);

// Knowledge Base - Categories
router.post('/kb/categories', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_MANAGE_CATEGORIES), createCategoryController);
router.get('/kb/categories', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getCategoriesController);
router.put('/kb/categories/:id', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_MANAGE_CATEGORIES), updateCategoryController);
router.delete('/kb/categories/:id', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_MANAGE_CATEGORIES), deleteCategoryController);

// Knowledge Base - DCR Integration
router.post('/dcr/:dcrId/promote-to-kb', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_CREATE), createArticleFromDCRController);

// Knowledge Base - Articles (Authenticated)
router.post('/kb/articles', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_CREATE), createArticleController);
router.get('/kb/articles', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getArticlesController);
router.get('/kb/articles/:id', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getArticleByIdController);
router.put('/kb/articles/:id', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), updateArticleController);
router.delete('/kb/articles/:id', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_DELETE), deleteArticleController);
router.get('/kb/articles/:id/versions', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getArticleVersionsController);

// Knowledge Base - Tags (optimized endpoint)
router.get('/kb/tags', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getAllTagsController);

// Knowledge Base - Analytics (Authenticated)
router.get('/kb/articles/:id/analytics', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getArticleAnalyticsController);

// Knowledge Base - SEO Management (Authenticated)
router.get('/kb/articles/:id/seo', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), getArticleSEOController);
router.put('/kb/articles/:id/seo', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), updateArticleSEOController);

// Knowledge Base - Security Monitoring (Authenticated)
router.get('/kb/security/events', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getSecurityEventsController);


// Multer error handling middleware
const handleMulterError = (err, req, res, next) => {
    if (err) {
        console.error('Multer error:', err);

        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({
                error: 'File too large. Maximum size is 5MB per image.'
            });
        }

        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                error: 'Unexpected file field. Please use "image" as the field name.'
            });
        }

        if (err.message) {
            return res.status(400).json({ error: err.message });
        }

        return res.status(500).json({ error: 'File upload failed' });
    }
    next();
};

// Knowledge Base - Image Attachments
router.post('/kb/articles/:id/images', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), uploadKBImage.single('image'), handleMulterError, uploadArticleImageController);
router.get('/kb/articles/:id/images', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_VIEW), getArticleImagesController);
router.delete('/kb/articles/:id/images/:imageId', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), deleteArticleImageController);
router.put('/kb/articles/:id/images/:imageId/featured', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), setFeaturedImageController);
router.put('/kb/articles/:id/images/reorder', isAuthenticated, authorize(PERMISSIONS.KNOWLEDGE_BASE_UPDATE), reorderImagesController);

// Serve uploaded images (static files)
router.use('/uploads/avatars', express.static('uploads/avatars', {
    maxAge: '1d',
    setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));
router.use('/uploads', express.static('uploads', {
    setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));

// Knowledge Base - Public Routes (SEO & Analytics)
router.get('/kb/public/sitemap.xml', generateSitemapController);
router.get('/kb/public/articles/:slug', setSecurityHeaders, configureCORS, validateSlug, logPublicAccess, getPublicArticleBySlugController, publicErrorHandler);
router.post('/kb/public/articles/:slug/read', setSecurityHeaders, configureCORS, validateSlug, recordArticleReadController, publicErrorHandler);

// Opportunities
router.get('/opportunities', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_VIEW), getAllOpportunitiesController);
router.post('/opportunities', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_CREATE), createOpportunityController);
// NOTE: specific sub-routes MUST come before /:id to prevent Express matching 'detailed'/'statuses' as an ID
router.get('/opportunities/detailed', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_VIEW), getOpportunityDetailedReport);
router.get('/opportunities/statuses', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_VIEW), getOpportunityStatusesController);
router.post('/opportunities/statuses', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_MANAGE_STATUSES), createStatusController);
router.put('/opportunities/statuses/:id', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_MANAGE_STATUSES), updateStatusController);
router.delete('/opportunities/statuses/:id', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_MANAGE_STATUSES), deleteStatusController);
// Parameterized routes come after all specific paths
router.get('/opportunities/:id', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_VIEW), getOpportunityByIdController);
router.put('/opportunities/:id', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_UPDATE), updateOpportunityController);
router.delete('/opportunities/:id', isAuthenticated, authorize(PERMISSIONS.OPPORTUNITIES_DELETE), deleteOpportunityController);

// User Preferences
router.get('/preferences/:username/:key', isAuthenticated, getPreference);
router.put('/preferences/:username/:key', isAuthenticated, updatePreference);

// Assets
router.get('/assets', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAllAssetsController);
router.get('/assets/stats', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAssetStatsController);
router.post('/assets', isAuthenticated, authorize(PERMISSIONS.ASSETS_CREATE), createAssetController);
router.get('/assets/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAssetByIdController);
router.put('/assets/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_UPDATE), updateAssetController);
router.delete('/assets/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_DELETE), deleteAssetController);
router.post('/assets/:id/assign', isAuthenticated, authorize(PERMISSIONS.ASSETS_ASSIGN), assignAssetController);
router.post('/assets/:id/unassign', isAuthenticated, authorize(PERMISSIONS.ASSETS_ASSIGN), unassignAssetController);
router.post('/assets/:id/restore', isAuthenticated, authorize(PERMISSIONS.ASSETS_DELETE), restoreAssetController);
router.get('/assets/:id/history', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAssetHistoryController);

// Asset Types
router.get('/asset-types', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAssetTypesController);
router.post('/asset-types', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), createAssetTypeController);
router.put('/asset-types/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), updateAssetTypeController);
router.delete('/asset-types/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), deleteAssetTypeController);

// Asset Categories
router.get('/asset-categories', isAuthenticated, authorize(PERMISSIONS.ASSETS_VIEW), getAssetCategoriesController);
router.post('/asset-categories', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), createAssetCategoryController);
router.put('/asset-categories/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), updateAssetCategoryController);
router.delete('/asset-categories/:id', isAuthenticated, authorize(PERMISSIONS.ASSETS_MANAGE_CATEGORIES), deleteAssetCategoryController);

// Teams
router.get('/teams', isAuthenticated, authorize(PERMISSIONS.TEAMS_VIEW), getAllTeamsController);
router.post('/teams', isAuthenticated, authorize(PERMISSIONS.TEAMS_MANAGE), createTeamController);
router.get('/teams/:id', isAuthenticated, authorize(PERMISSIONS.TEAMS_VIEW), getTeamByIdController);
router.put('/teams/:id', isAuthenticated, authorize(PERMISSIONS.TEAMS_MANAGE), updateTeamController);
router.delete('/teams/:id', isAuthenticated, authorize(PERMISSIONS.TEAMS_MANAGE), deleteTeamController);

// Team Members
router.post('/teams/:id/members', isAuthenticated, authorize(PERMISSIONS.TEAMS_MANAGE), assignUserToTeamController);
router.delete('/teams/:id/members/:userId', isAuthenticated, authorize(PERMISSIONS.TEAMS_MANAGE), removeUserFromTeamController);
router.get('/teams/:id/members', isAuthenticated, authorize(PERMISSIONS.TEAMS_VIEW), getTeamMembersController);

// User Teams
router.get('/users/:username/teams', isAuthenticated, getUserTeamsController);

// Team Stats
router.get('/teams/:id/stats', isAuthenticated, authorize(PERMISSIONS.TEAMS_VIEW), getTeamStatsController);

// Time Tracking - Time Entries
router.get('/time-tracking/entries/all', isAuthenticated, authorize([PERMISSIONS.TIME_TRACKING_VIEW_TEAM, PERMISSIONS.TIME_TRACKING_MANAGE]), getAllTimeEntriesController);
router.get('/time-tracking/entries', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getTimeEntriesController);
router.post('/time-tracking/entries', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), createTimeEntryController);
router.get('/time-tracking/entries/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getTimeEntryByIdController);
router.put('/time-tracking/entries/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), updateTimeEntryController);
router.delete('/time-tracking/entries/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), deleteTimeEntryController);

// Time Tracking - Customers (for time entry form)
router.get('/time-tracking/customers', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), fetchAllCustomers);

// Time Tracking - Timer
router.post('/time-tracking/timer/start', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), startTimerController);
router.post('/time-tracking/timer/stop/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), stopTimerController);
router.get('/time-tracking/timer/active', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_USE), getActiveTimerController);

// Time Tracking - Projects
router.get('/time-tracking/projects', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getAllProjectsController);
router.post('/time-tracking/projects', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), createProjectController);
router.get('/time-tracking/projects/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getProjectByIdController);
router.put('/time-tracking/projects/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), updateProjectController);
router.delete('/time-tracking/projects/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), deleteProjectController);
router.get('/time-tracking/projects/:id/stats', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getProjectStatsController);

// Time Tracking - Categories/Activity Types
router.get('/time-tracking/categories', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getAllCategoriesController);
router.post('/time-tracking/categories', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), createTimeTrackingCategoryController);
router.get('/time-tracking/categories/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getTimeTrackingCategoryByIdController);
router.put('/time-tracking/categories/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), updateTimeTrackingCategoryController);
router.delete('/time-tracking/categories/:id', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_MANAGE), deleteTimeTrackingCategoryController);
router.get('/time-tracking/categories/:id/stats', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getCategoryStatsController);

// Time Tracking - Reports
router.get('/time-tracking/reports', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getTimeReportsController);
router.get('/time-tracking/reports/detailed', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getDetailedReportsController);
router.get('/time-tracking/reports/export', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), exportEntriesController);
router.post('/time-tracking/reports/export-insights', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), exportInsightsController);
router.get('/time-tracking/reports/export-insights/status/:taskId', isAuthenticated, authorize(PERMISSIONS.TIME_TRACKING_VIEW), getExportStatusController);
router.get('/time-tracking/reports/export-insights/download/:taskId', isAuthenticated, downloadExportController);

// Reports 360 routes removed

// Call Log / Phone DCR
// These create DCR entries with call_source = 'phone', complementing the manual DCR module
router.post('/resolve-number', isAuthenticated, resolveNumberController);
router.post('/log-call', isAuthenticated, logCallController);
router.get('/call-logs', isAuthenticated, getCallLogsController);

// Phone Directory
router.get('/directory', isAuthenticated, authorize(PERMISSIONS.DIRECTORY_VIEW), getDirectoryController);
router.get('/directory/lookup', isAuthenticated, authorize(PERMISSIONS.DIRECTORY_VIEW), lookupNumberController);
router.post('/directory/sync', isAuthenticated, authorize(PERMISSIONS.DIRECTORY_MANAGE), syncDirectoryController);

// Self Appraisals - Admin
router.get('/appraisals/templates', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), getTemplates);
router.post('/appraisals/templates', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), createTemplate);
router.put('/appraisals/templates/:id', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), updateTemplate);
router.delete('/appraisals/templates/:id', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), deleteTemplate);
router.get('/appraisals/periods', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), getPeriods);
router.post('/appraisals/periods', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), createPeriod);
router.put('/appraisals/periods/:id/activate', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), activatePeriod);
router.put('/appraisals/periods/:id/close', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), closePeriod);
router.get('/appraisals/period/:period_id/submissions', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_VIEW_TEAM), getTeamAppraisals);
router.put('/appraisals/submissions/:id/review', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_VIEW_TEAM), reviewAppraisal);
router.delete('/appraisals/submissions/:id', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), deleteAppraisal);
router.delete('/appraisals/periods/:id', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_MANAGE), deletePeriod);

// Self Appraisals - User
router.get('/my/appraisal/active', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_SUBMIT), getMyActiveAppraisal);
router.post('/my/appraisal/save', isAuthenticated, authorize(PERMISSIONS.APPRAISALS_SUBMIT), saveMyAppraisal);

// Leaves
router.get('/leaves/types', isAuthenticated, getLeaveTypesController);
router.post('/leaves/apply', isAuthenticated, authorize(PERMISSIONS.LEAVES_APPLY), applyLeaveController);
router.get('/leaves/my', isAuthenticated, authorize([PERMISSIONS.LEAVES_VIEW, PERMISSIONS.LEAVES_APPLY], { match: 'any' }), getMyLeavesController);
router.get('/leaves/all', isAuthenticated, authorize([PERMISSIONS.LEAVES_VIEW_ALL, PERMISSIONS.LEAVES_APPROVE], { match: 'any' }), getAllLeavesController);
router.put('/leaves/action/:requestId', isAuthenticated, authorize(PERMISSIONS.LEAVES_APPROVE), actionLeaveController);
router.get('/leaves/balances', isAuthenticated, authorize([PERMISSIONS.LEAVES_VIEW, PERMISSIONS.LEAVES_APPLY], { match: 'any' }), getMyBalancesController);
router.get('/leaves/stats/pending-counts', isAuthenticated, authorize([PERMISSIONS.LEAVES_APPROVE, PERMISSIONS.PERMISSIONS_APPROVE], { match: 'any' }), getPendingCountsController);

// Admin: Leave Types & Admin Balances
router.post('/leaves/types', isAuthenticated, authorize(PERMISSIONS.LEAVES_MANAGE_TYPES), createLeaveTypeController);
router.put('/leaves/types/:id', isAuthenticated, authorize(PERMISSIONS.LEAVES_MANAGE_TYPES), updateLeaveTypeController);
router.delete('/leaves/types/:id', isAuthenticated, authorize(PERMISSIONS.LEAVES_MANAGE_TYPES), deleteLeaveTypeController);
router.get('/leaves/permission-settings', isAuthenticated, getPermissionSettingsController);
router.put('/leaves/permission-settings', isAuthenticated, authorize(PERMISSIONS.LEAVES_MANAGE_TYPES), updatePermissionSettingsController);
router.get('/leaves/balances/all', isAuthenticated, authorize([PERMISSIONS.LEAVES_MANAGE_TYPES, PERMISSIONS.HOLIDAYS_MANAGE], { match: 'any' }), getAllUserBalancesController);
router.post('/leaves/balances/adjust', isAuthenticated, authorize(PERMISSIONS.LEAVES_MANAGE_TYPES), adjustUserBalanceController);

// Permissions (Short duration)
router.post('/permissions/apply', isAuthenticated, authorize(PERMISSIONS.PERMISSIONS_APPLY), applyPermissionController);
router.get('/permissions/my', isAuthenticated, authorize([PERMISSIONS.LEAVES_VIEW, PERMISSIONS.PERMISSIONS_APPLY], { match: 'any' }), getMyPermissionsController);
router.get('/permissions/all', isAuthenticated, authorize([PERMISSIONS.PERMISSIONS_APPROVE, PERMISSIONS.LEAVES_APPROVE], { match: 'any' }), getAllPermissionsController);
router.put('/permissions/action/:requestId', isAuthenticated, authorize(PERMISSIONS.PERMISSIONS_APPROVE), actionPermissionController);

// Holidays
router.get('/holidays', isAuthenticated, getHolidaysController);
router.post('/holidays', isAuthenticated, authorize([PERMISSIONS.HOLIDAYS_MANAGE, PERMISSIONS.LEAVES_MANAGE_TYPES], { match: 'any' }), createHolidayController);
router.post('/holidays/copy-year', isAuthenticated, authorize([PERMISSIONS.HOLIDAYS_MANAGE, PERMISSIONS.LEAVES_MANAGE_TYPES], { match: 'any' }), copyHolidaysNextYearController);
router.put('/holidays/:id', isAuthenticated, authorize([PERMISSIONS.HOLIDAYS_MANAGE, PERMISSIONS.LEAVES_MANAGE_TYPES], { match: 'any' }), updateHolidayController);
router.delete('/holidays/:id', isAuthenticated, authorize([PERMISSIONS.HOLIDAYS_MANAGE, PERMISSIONS.LEAVES_MANAGE_TYPES], { match: 'any' }), deleteHolidayController);

// Goals Module Endpoints
router.get('/goals/dashboard-stats', isAuthenticated, authorize(['goals.view']), getDashboardStats);
router.post('/goals/trigger-daily-reminders', isAuthenticated, triggerDailyGoalRemindersCtrl);
router.get('/goals/export', isAuthenticated, authorize(['goals.export']), exportGoalsReport);
router.get('/goals', isAuthenticated, authorize(['goals.view']), getGoalsList);
router.post('/goals', isAuthenticated, authorize(['goals.create']), postGoal);
router.get('/goals/:id', isAuthenticated, authorize(['goals.view']), getSingleGoal);
router.put('/goals/:id', isAuthenticated, authorize(['goals.edit']), putGoal);
router.delete('/goals/:id', isAuthenticated, authorize(['goals.delete']), removeGoal);
router.patch('/goals/:id/progress', isAuthenticated, authorize(['goals.change_status']), patchProgress);
router.patch('/goals/:id/status', isAuthenticated, authorize(['goals.change_status']), patchStatus);
router.get('/goals/:id/activity', isAuthenticated, authorize(['goals.view']), getGoalActivityLogsCtrl);

// Attachments & Comments
router.post('/goals/:id/attachments', isAuthenticated, authorize(['goals.edit']), uploadGoalAttachmentMiddleware.single('file'), uploadGoalAttachmentCtrl);
router.delete('/goals/:id/attachments/:attachmentId', isAuthenticated, authorize(['goals.edit']), deleteGoalAttachmentCtrl);
router.post('/goals/:id/comments', isAuthenticated, authorize(['goals.view']), postGoalCommentCtrl);

// Goal Categories Masters
router.get('/goal-categories', isAuthenticated, getGoalCategoriesCtrl);
router.post('/goal-categories', isAuthenticated, authorize(['goals.configure_categories']), postGoalCategoryCtrl);
router.put('/goal-categories/:id', isAuthenticated, authorize(['goals.configure_categories']), putGoalCategoryCtrl);
router.delete('/goal-categories/:id', isAuthenticated, authorize(['goals.configure_categories']), deleteGoalCategoryCtrl);

// Business Impact Masters
router.get('/business-impacts', isAuthenticated, getGoalImpactsCtrl);
router.post('/business-impacts', isAuthenticated, authorize(['goals.configure_business_impact']), postGoalImpactCtrl);
router.put('/business-impacts/:id', isAuthenticated, authorize(['goals.configure_business_impact']), putGoalImpactCtrl);
router.delete('/business-impacts/:id', isAuthenticated, authorize(['goals.configure_business_impact']), deleteGoalImpactCtrl);

// Goal Status Masters
router.get('/goal-statuses', isAuthenticated, getGoalStatusesCtrl);
router.post('/goal-statuses', isAuthenticated, authorize(['goals.configure_status']), postGoalStatusCtrl);
router.put('/goal-statuses/:id', isAuthenticated, authorize(['goals.configure_status']), putGoalStatusCtrl);
router.delete('/goal-statuses/:id', isAuthenticated, authorize(['goals.configure_status']), deleteGoalStatusCtrl);

// Birthday Experience Engine Routes
router.get('/birthday-experience/settings', isAuthenticated, getBirthdayAdminSettings);
router.put('/birthday-experience/settings', isAuthenticated, authorize([PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.BIRTHDAYS_MANAGE]), updateBirthdayAdminSettings);
router.get('/birthday-experience/today-team', isAuthenticated, getTodayTeamBirthdays);

// Tasks Module Routes
router.get('/tasks', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW]), getTasksController);
router.get('/tasks/stats', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW]), getTaskStatsController);
router.get('/tasks/categories', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW]), getTaskCategoriesController);
router.get('/tasks/analytics', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW_ANALYTICS, PERMISSIONS.TASKS_VIEW_ALL, PERMISSIONS.TASKS_MANAGE_ALL], { match: 'any' }), getTaskAnalyticsController);
router.get('/tasks/manageable-users', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW]), getManageableUsersController);
router.post('/tasks/trigger-daily-digest', isAuthenticated, authorize([PERMISSIONS.TASKS_MANAGE_ALL]), triggerDailyTaskDigestController);
router.get('/tasks/:id', isAuthenticated, authorize([PERMISSIONS.TASKS_VIEW]), getTaskByIdController);
router.post('/tasks', isAuthenticated, authorize([PERMISSIONS.TASKS_CREATE]), createTaskController);
router.patch('/tasks/:id', isAuthenticated, authorize([PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_UPDATE_ASSIGNED], { match: 'any' }), updateTaskController);
router.patch('/tasks/:id/status', isAuthenticated, authorize([PERMISSIONS.TASKS_UPDATE_ASSIGNED, PERMISSIONS.TASKS_COMPLETE], { match: 'any' }), changeTaskStatusController);
router.patch('/tasks/:id/assignee', isAuthenticated, authorize([PERMISSIONS.TASKS_ASSIGN, PERMISSIONS.TASKS_REASSIGN], { match: 'any' }), reassignTaskController);
router.delete('/tasks/:id', isAuthenticated, authorize([PERMISSIONS.TASKS_DELETE]), deleteTaskController);

// Checklist items
router.post('/tasks/:id/checklist', isAuthenticated, authorize([PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_UPDATE_ASSIGNED], { match: 'any' }), addChecklistController);
router.patch('/tasks/:id/checklist/:itemId', isAuthenticated, authorize([PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_UPDATE_ASSIGNED], { match: 'any' }), updateChecklistController);
router.delete('/tasks/:id/checklist/:itemId', isAuthenticated, authorize([PERMISSIONS.TASKS_UPDATE, PERMISSIONS.TASKS_UPDATE_ASSIGNED], { match: 'any' }), deleteChecklistController);

// Comments & Attachments
router.post('/tasks/:id/comments', isAuthenticated, authorize([PERMISSIONS.TASKS_COMMENT, PERMISSIONS.TASKS_VIEW], { match: 'any' }), addCommentController);
router.post('/tasks/:id/attachments', isAuthenticated, authorize([PERMISSIONS.TASKS_ATTACHMENTS]), uploadTaskAttachmentMiddleware.single('file'), uploadTaskAttachmentController);
router.get('/tasks/:id/attachments/:attachmentId/download', isAuthenticated, authorize([PERMISSIONS.TASKS_ATTACHMENTS, PERMISSIONS.TASKS_VIEW], { match: 'any' }), downloadTaskAttachmentController);
router.delete('/tasks/:id/attachments/:attachmentId', isAuthenticated, authorize([PERMISSIONS.TASKS_ATTACHMENTS]), deleteTaskAttachmentController);

// Payments & Billing Cycles Module (Admin-Only RBAC)
router.get('/payments', isAuthenticated, authorize([PERMISSIONS.PAYMENTS_VIEW]), getPaymentsLedgerController);
router.get('/subscriptions/:id/cycles', isAuthenticated, authorize([PERMISSIONS.PAYMENTS_VIEW]), getSubscriptionCyclesController);
router.post('/subscriptions/:id/offline-payment', isAuthenticated, authorize([PERMISSIONS.PAYMENTS_MANAGE]), recordOfflinePaymentController);

// Bulk Communication Module
router.get('/bulk-communication/filter-options', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_VIEW), getFilterOptionsController);
router.post('/bulk-communication/preview', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_VIEW), previewAudienceController);
router.post('/bulk-communication/test', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_SEND), sendTestBulkEmailController);
router.post('/bulk-communication/send', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_SEND), sendBulkCampaignController);
router.get('/bulk-communication/campaigns', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_VIEW), listCampaignsController);
router.get('/bulk-communication/campaigns/:id', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_VIEW), getCampaignDetailsController);
router.post('/bulk-communication/campaigns/:id/resend-failed', isAuthenticated, authorize(PERMISSIONS.BULK_COMMUNICATION_SEND), resendFailedCampaignController);

// Customer Visit Report (CVR) Module
router.get('/cvr/visits', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getVisitsController);
router.get('/cvr/calendar', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getCalendarVisitsController);
router.get('/cvr/stats', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getVisitStatsController);
router.get('/cvr/users', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getCvrUsersController);
router.get('/cvr/actions', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getFollowUpActionsController);
router.get('/cvr/customers/:customerId/history', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getCustomerVisitHistoryController);
router.get('/cvr/visits/:id', isAuthenticated, authorize([PERMISSIONS.CVR_VIEW]), getVisitByIdController);
router.post('/cvr/visits', isAuthenticated, authorize([PERMISSIONS.CVR_CREATE]), createVisitController);
router.put('/cvr/visits/:id', isAuthenticated, authorize([PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), updateVisitController);
router.patch('/cvr/visits/:id/document', isAuthenticated, authorize([PERMISSIONS.CVR_DOCUMENT, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), documentVisitController);
router.delete('/cvr/visits/:id', isAuthenticated, authorize([PERMISSIONS.CVR_DELETE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), deleteVisitController);

// CVR Findings (Opportunities, Upsells, Concerns, Support Issues)
router.post('/cvr/visits/:id/findings', isAuthenticated, authorize([PERMISSIONS.CVR_DOCUMENT, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), addFindingController);
router.patch('/cvr/visits/:id/findings/:findingId', isAuthenticated, authorize([PERMISSIONS.CVR_DOCUMENT, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), updateFindingController);
router.delete('/cvr/visits/:id/findings/:findingId', isAuthenticated, authorize([PERMISSIONS.CVR_DOCUMENT, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), deleteFindingController);
router.post('/cvr/visits/:id/findings/:findingId/promote-opportunity', isAuthenticated, authorize([PERMISSIONS.OPPORTUNITIES_CREATE, PERMISSIONS.CVR_DOCUMENT], { match: 'all' }), promoteFindingToOpportunityController);

// CVR Follow-up Actions
router.post('/cvr/visits/:id/actions', isAuthenticated, authorize([PERMISSIONS.CVR_ASSIGN_ACTIONS, PERMISSIONS.CVR_UPDATE, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), addFollowUpActionController);
router.patch('/cvr/visits/:id/actions/:actionId', isAuthenticated, authorize([PERMISSIONS.CVR_UPDATE_ACTIONS, PERMISSIONS.CVR_ASSIGN_ACTIONS, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), updateFollowUpActionController);
router.delete('/cvr/visits/:id/actions/:actionId', isAuthenticated, authorize([PERMISSIONS.CVR_ASSIGN_ACTIONS, PERMISSIONS.CVR_MANAGE_ALL], { match: 'any' }), deleteFollowUpActionController);

export default router;

