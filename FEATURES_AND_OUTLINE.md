# SubSync (OCS BOP) — Full Application Outline & Detailed Features List

> Generated from the extracted knowledge graph (`graphify-out/graph.json`) and package manifests (`subsync/package.json`, `server/package.json`).

---

## 1. System Architecture & Tech Stack

### 1.1 Frontend (`subsync/`)
- **Framework & Build:** React + Vite (`subsync` `v2.6.0`, ESM) with Progressive Web App (PWA) support via Workbox service worker (`subsync/dev-dist/workbox-5a5d9309.js`).
- **State Management & Networking:** Redux Toolkit (`@reduxjs/toolkit@^2.8.2`), `react-redux`, and `axios@^1.7.7`.
- **UI & Design System:** Tailwind CSS (`tailwind.config.js`, `tailwindcss-animate`), Radix UI primitives + shadcn/ui (`components.json`), `lucide-react`, `class-variance-authority`, `clsx`, and `cmdk@^1.0.0` (Command Palette).
- **Data Visualization & Exports:** `recharts`, `chart.js@^4.4.6`, `react-chartjs-2`, `jspdf@^3.0.1`, `jspdf-autotable`, `papaparse`, and `file-saver@^2.0.5`.
- **Drag-and-Drop & Animations:** `@dnd-kit/core@^6.3.1`, `@dnd-kit/sortable@^10.0.0`, `@dnd-kit/utilities@^3.2.2`, `framer-motion`, and `gsap` (`@gsap/react@^2.1.2`).
- **Inputs & Forms:** `libphonenumber-js@^1.12.5`, `react-phone-number-input@^3.4.12`, `react-select`, `react-select-country-list`, and `date-fns@^4.1.0`.

### 1.2 Mobile (`subsync/android/`)
- **Runtime:** Capacitor (`@capacitor/core@^8.2.0`, `@capacitor/android@^8.1.0`, `@capacitor/app@^8.0.1`, `@capacitor/preferences@^8.0.1`).
- **Native Java Components (`subsync/android/app/src/main/java/com/subsync/app/`):**
  - `MainActivity.java` — Capacitor `BridgeActivity` entry point.
  - `CallDetectorPlugin.java` — Custom Capacitor plugin bridging native call events to the web layer (`subsync/src/plugins/`).
  - `CallBackgroundService.java` — Foreground/background service with notification channel for continuous call monitoring.
  - `CallOverlayService.java` — Native overlay window displaying caller details and post-call actions.
  - `CallReceiver.java`, `BootReceiver.java`, `CallTracker.java` — Broadcast receivers for phone state changes and device boot persistence.

### 1.3 Backend (`server/`)
- **Framework:** Node.js + Express (`express@^4.21.1`, ESM).
- **Database & Caching:** MySQL (`mysql2@^3.11.3`), Redis (`ioredis@^5.3.2`), and `express-mysql-session@^3.0.3`.
- **Queues & Scheduling:** `bullmq@^5.20.0`, `@bull-board/api@^5.20.0`, `@bull-board/express@^5.20.0`, and `node-cron@^3.0.3`.
- **Auth & Security:** `jsonwebtoken@^9.0.2`, `bcrypt@^5.1.1`, `express-session@^1.18.1`, `helmet@^8.0.0`, `cors@^2.8.5`, and `express-rate-limit@^7.4.1`.
- **Email, Payments & Media:** `nodemailer@^6.9.8`, `@sendgrid/mail@^8.1.3`, `handlebars@^4.7.8`, `razorpay@^2.9.8`, `multer@^1.4.5-lts.1`, and `sharp@^0.34.5`.
- **Document & Chart Generation:** `pdfkit@^0.19.1`, `exceljs@^4.4.0`, and `chartjs-node-canvas@^5.0.0`.

### 1.4 Auxiliary Workspace Components
- **Browser Extension (`extension/`):** 14 files for browser-level integration.
- **Data Import Scripts:** Python utilities (`server/generate_filtered_csv.py`, `server/insertcustomer.py`) using `pandas`, `numpy`, and `pymysql`.

---

## 2. Detailed Feature Modules & Capabilities

### 2.1 CRM, Customers & Contacts
- **Customer Management** (`subsync/src/features/Customers/`, `server/controllers/customerController.js`)
  - Create, list, view, and update customer profiles (`createCustomer`, `fetchAllCustomers`, `fetchAllCustomerDetails`, `customerDetailsByID`, `updateCustomerDetails`).
  - Bulk customer CSV/data import (`importCustomers`).
  - Phone-number-based customer lookup (`searchByPhoneController`).
  - Add contacts directly to a customer record (`addCustomerContactController`).
- **Contact Directory** (`subsync/src/features/Contacts/`, `server/controllers/contactController.js`)
  - Full contact CRUD (`createContact`, `getContacts`, `getContactById`, `getContactByIdController`, `updateContact`, `deleteContact`).
  - Create contacts directly from Daily Call Report (DCR) entries (`createContactFromDcrController`).

### 2.2 Subscriptions, Renewals & Billing
- **Subscriptions** (`subsync/src/features/Subscriptions/`, `server/controllers/subscriptionController.js`, `server/controllers/subscriptionReminderController.js`)
  - Full subscription lifecycle: create, list, inspect by ID, update, delete, renew (`renewSubscriptionController`), archive, and unarchive.
  - Subscription audit history (`getSubscriptionHistoryController`).
  - Renewal reminders: enqueue automated reminders (`enqueueRemindersController`), send manual reminders (`sendReminderController`), and preview reminder/renewal emails (`previewReminderController`, `previewRenewalEmailController`).
- **Reminder Policies** (`server/controllers/reminderPolicyController.js`, `server/services/reminderService.js`)
  - Create, list, view, update, and delete configurable reminder schedules/policies.
- **Payments & Checkout** (`subsync/src/features/Payment/`, `server/controllers/paymentController.js`, `server/services/paymentService.js`, `server/routes/publicPaymentRoutes.js`)
  - Generate subscription payment links (`getSubscriptionPaymentLinkController`) and view subscription billing cycles (`getSubscriptionCyclesController`).
  - Public checkout details and payment verification (`getPublicCheckoutDetailsController`, `verifyPublicPaymentController`).
  - Razorpay webhook processing (`razorpayWebhookController`), offline payment recording (`recordOfflinePaymentController`), and a unified payments ledger (`getPaymentsLedgerController`).
- **Taxes, GST & Payment Terms** (`server/controllers/taxController.js`, `server/controllers/gstSettingsController.js`, `server/controllers/paymentTermsController.js`)
  - Tax rates and tax groups CRUD (`createTax`, `editTax`, `deleteTax`, `getAllTaxes`, `getAllActiveTaxRates`, `createTaxGroupController`, `deleteTaxGroupController`, `getAllTaxGroupsController`).
  - Global GST configuration (`getGSTSettingsController`, `updateGSTSettingsController`).
  - Payment terms CRUD and default term selection (`createPaymentTerm`, `getPaymentTerms`, `getPaymentTerm`, `updatePaymentTermById`, `deletePaymentTermById`, `setDefaultPaymentTerm`).

### 2.3 Domains, Services, Vendors & Catalog
- **Domains** (`subsync/src/features/Domains/`, `server/controllers/domainController.js`)
  - Domain CRUD (`createDomain`, `fetchAllDomains`, `fetchAllDomainDetails`, `domainDetailsByID`, `updateDomainDetails`, `deleteDomainById`).
  - Bulk domain import (`importDomains`) and DCR-linked domain details (`getDomainDetailsForDcr`).
- **Services** (`subsync/src/features/Services/`, `server/controllers/serviceController.js`)
  - Service catalog CRUD (`createServiceController`, `getAllServicesController`, `getServiceByIdController`, `updateServiceController`, `deleteServiceController`).
- **Vendors** (`subsync/src/features/Vendors/`, `server/controllers/vendorController.js`)
  - Vendor CRUD (`createVendorController`, `getAllVendorsController`, `getVendorByIdController`, `updateVendorController`, `deleteVendorController`).
- **Categories & Item Groups** (`server/controllers/categoriesController.js`, `server/controllers/itemGroupController.js`)
  - Category management with usage stats (`getCategoryStatsController`) and item group CRUD.

### 2.4 Sales Pipeline & Opportunities
- **Opportunities** (`subsync/src/features/Opportunities/`, `server/controllers/opportunityController.js`, `server/models/opportunityModel.js`)
  - Opportunity CRUD (`createOpportunityController`, `getAllOpportunitiesController`, `getOpportunityByIdController`, `deleteOpportunityController`).
  - Configurable pipeline statuses (`getOpportunityStatusesController`, `createStatusController`, `deleteStatusController`).
  - Drag-and-drop Kanban/pipeline board (`OpportunityPipelineView`, `OpportunityCard`, `DroppableColumn`, `SortableCard` using `@dnd-kit/sortable`).
  - Detailed opportunity reporting (`getOpportunityDetailedReport`).

### 2.5 Work Management: Tasks, Projects, Time Tracking & DCR
- **Tasks & Kanban** (`subsync/src/features/Tasks/`, `server/controllers/taskController.js`, `server/services/taskService.js`)
  - Task CRUD, status transitions (`changeTaskStatusController`), checklists (`addChecklistController`, `deleteChecklistController`), comments (`addCommentController`), and file attachments (upload/download/delete).
  - Kanban board with drag-and-drop columns (`TaskKanbanView.jsx`, `KanbanCard`, `KanbanColumn`).
  - Automated task digest & weekly task reports (`taskDigestService.js`, `weeklyTaskReportService.js`).
- **Projects** (`server/controllers/projectsController.js`)
  - Project CRUD and project-level statistics (`getProjectStatsController`).
- **Time Tracking** (`subsync/src/features/TimeTracking/`, `server/controllers/timeTrackingController.js`, `server/services/timeTrackingReportService.js`)
  - Live timer controls (`startTimerController`, `getActiveTimerController`) and quick-timer button (`QuickTimerButton.jsx`) in the UI.
  - Manual time entry CRUD (`createTimeEntryController`, `getTimeEntriesController`, `getAllTimeEntriesController`, `getTimeEntryByIdController`, `deleteTimeEntryController`).
  - Time reports and daily automated time-tracking email reports (`getTimeReportsController`, `sendDailyTimeTrackingReports`).
- **Daily Call / Work Reports (DCR)** (`subsync/src/features/DCR/`, `server/controllers/dcrController.js`, `server/services/dcrService.js`)
  - Create, list, view, and delete DCR entries (`createDcr`, `getDcrList`, `getDcrById`, `deleteDcr`).
  - User-level and aggregate DCR statistics (`getDcrStats`, `getUserDcrStats`, `getDcrUsers`) and detailed DCR reports (`getDcrDetailedReport`).

### 2.6 HR, Goals, Appraisals, Leaves & Assets
- **Goals & Master Configuration** (`subsync/src/features/Goals/`, `server/controllers/goalController.js`, `server/controllers/goalMasterController.js`)
  - Goal lifecycle: list, single view, progress/status updates (`patchProgress`, `patchStatus`), comments (`postComment`), activity logs (`getActivityLogs`), dashboard stats (`getDashboardStats`), and goal report exports (`exportGoalsReport`).
  - Master lookup management for goal categories, impacts, and statuses.
  - Goal notifications and digests (`goalNotificationService.js`, `goalDigestService.js`).
- **Appraisals** (`subsync/src/features/Appraisals/`, `server/controllers/appraisalController.js`, `server/services/appraisalService.js`)
  - Appraisal period management (`createPeriod`, `activatePeriod`, `closePeriod`, `deletePeriod`), template management (`createTemplate`, `deleteTemplate`), employee active appraisal views (`getMyActiveAppraisal`), and admin manager (`AdminAppraisalManager.jsx`).
  - Automated appraisal activation and reminder emails (`triggerAppraisalActivationEmails`, `sendAppraisalReminders`).
- **Leaves, Holidays & Short Permissions** (`subsync/src/features/Leaves/`, `server/controllers/leaveController.js`, `server/controllers/permissionRequestController.js`)
  - Leave applications, manager approval/action workflows (`applyLeaveController`, `actionLeaveController`), leave balance adjustments (`adjustUserBalanceController`), leave types, and holiday calendars (with next-year copy via `copyHolidaysNextYearController`).
  - Automated leave notifications (`leaveNotificationService.js`).
  - Short permission requests (`applyPermissionController`, `actionPermissionController`, `getMyPermissionsController`, `getAllPermissionsController`).
- **Teams & Birthdays** (`server/controllers/teamsController.js`, `subsync/src/features/Birthdays/`, `server/controllers/birthdayController.js`, `server/controllers/birthdayExperienceController.js`)
  - Team CRUD, member assignment (`assignUserToTeamController`), and team statistics (`getTeamStatsController`, `getUserTeamsController`).
  - Team birthday sync (`syncBirthdaysController`), upcoming/today birthday feeds, manual birthday wishes (`sendManualBirthdayWishController`), and admin birthday experience settings.
- **Asset Management** (`subsync/src/features/Assets/`, `server/controllers/assetController.js`)
  - Asset, asset type, and asset category CRUD, plus assigning assets to users (`assignAssetController`).

### 2.7 Knowledge Base & SEO
- **Knowledge Base** (`subsync/src/features/KnowledgeBase/`, `server/controllers/kbController.js`, `server/controllers/kbImageController.js`)
  - Article and category CRUD (`createArticleController`, `deleteArticleController`, `createCategoryController`, `deleteCategoryController`).
  - Convert DCR entries directly into KB articles (`createArticleFromDCRController`).
  - Tagging (`getAllTagsController`), article analytics (`getArticleAnalyticsController`), and XML sitemap generation (`generateSitemapController`).
  - Article image management: upload, list, reorder, set featured image, and delete (`uploadArticleImageController`, `getArticleImagesController`, `reorderImagesController`, `setFeaturedImageController`, `deleteArticleImageController`).

### 2.8 Dashboards, Analytics, Reports360 & Exports
- **Dashboard** (`subsync/src/features/Dashboard/`, `server/controllers/dashboardController.js`)
  - Admin-configurable dashboard tabs and widgets (`getAdminTabsController`, `getAdminWidgetsController`, `getDashboardConfigController`).
  - Built-in widgets for renewals (`getRenewalsController`), expired services (`getExpiredServicesController`), productivity trends (`getProductivityTrendController`), birthdays (`getBirthdaysController`), and opportunities (`OpportunitiesTab.jsx`).
- **Reports360 & Insights** (`subsync/src/features/Reports360/`, `server/controllers/reportsController.js`, `server/controllers/exportController.js`, `server/services/insightsService.js`)
  - Detailed cross-module reports (`getDetailedReportsController`), user insights (`compileUsersInsights`, `generateUserInsights`), and exportable entries (`exportEntriesController`, `exportInsightsController`).
  - Background/tracked export jobs with Excel (`excelExportService.js`), PDF (`pdfExportService.js`), and CSV (`papaparse`, `exportHelpers.js`) outputs (`getExportStatusController`, `downloadExportController`).
- **Scheduled Report Digests** (`server/controllers/developerController.js`, `server/services/weeklyProductHoursReportService.js`, `server/services/monthlyProductHoursReportService.js`)
  - Daily time tracking, weekly task, weekly product-hours, and monthly product-hours email reports with server-rendered charts (`chartjs-node-canvas`).

### 2.9 Call Detection & Phone Directory (Android + Web)
- **Mobile Call Integration** (`subsync/src/features/CallLog/`, `subsync/src/components/CallLogManager.jsx`, `subsync/src/components/PostCallDialog.jsx`, `subsync/src/plugins/`)
  - Real-time incoming/outgoing call detection via Android `CallBackgroundService` & `CallOverlayService`.
  - Automatic caller ID resolution against CRM contacts/directory, in-call overlay, and post-call logging dialog.
- **Server Call Logs & Directory** (`subsync/src/features/PhoneDirectory/`, `server/controllers/callLogController.js`, `server/controllers/directoryController.js`)
  - Log calls (`logCallController`), list call logs (`getCallLogsController`), resolve numbers (`resolveNumberController`, `lookupNumberController`), and sync the phone directory (`syncDirectoryController`).

### 2.10 Administration, Security, Integrations & Utilities
- **Authentication, Users & RBAC** (`subsync/src/features/Auth/`, `server/controllers/loginController.js`, `server/controllers/userController.js`, `server/controllers/rbacController.js`, `server/controllers/userPermissionOverrideController.js`, `server/middlewares/auth.js`)
  - JWT + session authentication (`validateLogin`, `logoutUser`, `isAuthenticated`, `authorize`).
  - User CRUD (`createUserController`, `getallUsers`, `getUser`, `updateUserController`, `deleteUserController`).
  - Role-based permissions (`createRoleController`, `updateRoleController`, `deleteRoleController`, `assignPermissionsController`, `listPermissionsController`, `listRolesController`, `getUsersByRoleController`) and per-user permission overrides (`setUserOverrideController`, `batchSetUserOverridesController`, `removeUserOverrideController`, `removeAllUserOverridesController`).
  - Frontend permission gating (`PermissionCheck.jsx`, `PermissionGate.jsx`).
- **Helpdesk / External CRM Sync & Queues** (`server/controllers/helpdeskController.js`, `server/controllers/helpdeskSettingsController.js`, `server/controllers/crmWebhookController.js`, `server/services/crmCacheService.js`, `server/queues/`)
  - Helpdesk integration settings, connection testing (`testConnection`), webhook ingestion (`handleCrmEvent`), webhook event logs/history, and Redis-cached CRM customer/domain/service/subscription views.
  - BullMQ job queues (`queueConfig.js`) with Bull Board UI (`bullBoard.js`).
- **Database Backups** (`subsync/src/features/Backups/`, `server/controllers/backupController.js`, `server/services/backupService.js`)
  - Backup schedule/configuration CRUD, backup history inspection, downloadable backups, and database restoration (`restoreFromBackup`).
- **Email Templates & Logs** (`server/controllers/emailTemplateController.js`, `server/controllers/activityLogController.js`, `server/controllers/notificationLogController.js`)
  - Email template CRUD and live preview (`previewEmailTemplateController`).
  - System activity logs (`getLogs`) and notification delivery logs (`listNotificationLogsController`, `getNotificationLogController`).
- **Public Security & Rate Limiting** (`server/middlewares/publicSecurity.js`, `server/middlewares/rateLimiter.js`, `server/utils/securityHelper.js`)
  - CORS policies, field allowlisting (`ALLOWED_PUBLIC_FIELDS`), suspicious activity detection, public access logging, and endpoint rate limiting.
- **UX, Settings & Productivity Tools** (`subsync/src/features/Settings/`, `subsync/src/features/QuickTools/`, `subsync/src/features/ReleaseGuide/`, `subsync/src/features/Help/`, `server/controllers/quickToolsController.js`, `server/controllers/userPreferencesController.js`, `server/controllers/quoteController.js`)
  - Command Palette (`CommandPalette.jsx`), collapsible & folder-organized sidebar (`useSidebarFolders.js`), floating calculator (`FloatingCalculator`), quick tools manager with URL previews (`previewUrlController`), theme & festival splash screens (`SplashScreen.jsx`, `festivalThemes.js`), public quotes widget, release guide modal (`ReleaseGuideModal.jsx`), and persisted user preferences.
