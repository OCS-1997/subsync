# Graph Report - subsync  (2026-12-10)

## Corpus Check
- Large corpus: 728 files · ~529,843 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 3042 nodes · 14292 edges · 110 communities (82 shown, 28 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 461 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Feature Views & Card UI
- Icons, Badges & Mobile Nav
- CSV Export & Animations
- Permissions & Quick Timer UI
- Contacts & Helpdesk Tests
- Command Palette & Date UI
- Appraisals, Dev & Projects API
- Frontend Package Dependencies
- Charts, Redux & Theme UI
- Backend Package Dependencies
- BullMQ Queues & CRM Sync
- Phone & Country Select Inputs
- Knowledge Base API & SEO
- Leave & Holiday Management API
- Data Tables & Hover Cards
- Task Service & Controllers
- Payments & Email Previews
- Opportunities & KB Image Uploads
- Goals & Digest Services
- Customers & Domains API
- Navigation Bar & App Modules
- Product & Task Email Reports
- Asset Management API
- Database Backup Service
- Tax & Tax Groups API
- Admin Dashboard & Widgets API
- Domain Details & Redux Slice
- Capacitor Android Plugin Core
- ESLint & Build Tooling
- Public Security & Rate Limiting
- Sidebar Folder Tree Hook
- Birthday Experience API
- Android Broadcast Receivers
- DCR Reports & Service
- Goal Master Lookup API
- Frontend Auth State & Utils
- Quick Tools API & Service
- RBAC Roles & Permissions API
- Accordion & SplitText UI
- Call Log Manager UI
- Android Overlay View Events
- Chart.js & File Saver
- Subscriptions & History API
- Appraisal Redux Slice
- Notification Logs & Reminders
- Redux Store & Global Styles
- Call Logs & Directory API
- Teams Management API
- Time Tracking API
- ID Generation & Validation
- Workbox Service Worker Routing
- Collapsed Sidebar Navigation
- App Root, Error Boundary & PWA
- Excel & Insights Export API
- Floating Calculator Widget
- Permission Requests & Constants
- Axios & PDF Export
- Shadcn Components Config
- Sidebar Flyout & Collapse
- DCR Redux Slice
- Python CSV Import Scripts
- User Management API
- User Permission Overrides API
- Workbox Precache Controller
- Workbox Strategy Handler
- Release Guide Modal UI
- Sidebar State & Persistence
- Call Detector Web Plugin
- Post-Call Dialog & Capacitor
- Categories Management API
- Payment Terms API
- Android Instrumentation Tests
- Email Templates API
- Item Groups API
- Daily Time Tracking Reports
- Android Call Background Service
- Workbox Precache Key Plugin
- Workbox Router & Fetch Listener
- Splash Screen & Festival Themes
- Sortable Opportunity Cards
- Detailed Reports & Insights
- Email HTML Verification Script
- Workbox Navigation & RegExp Routes
- Android MainActivity
- Task Kanban Drag-and-Drop
- Toast Notification Helpers
- Public Quotes Controller
- Auth Middleware & Public Routes
- Workbox Precache Install Plugin
- Workbox Base Strategy
- Frontend NPM Scripts
- Capacitor CLI Config
- Tailwind CSS Config
- Time Formatting Utilities
- Feature Separator Component
- Web App HTML Entry

## God Nodes (most connected - your core abstractions)
1. `Button` - 323 edges
2. `cn()` - 286 edges
3. `react` - 246 edges
4. `lucide-react` - 212 edges
5. `Card` - 210 edges
6. `CardContent` - 205 edges
7. `Input` - 195 edges
8. `Badge()` - 168 edges
9. `CardHeader` - 163 edges
10. `CardTitle` - 163 edges

## Surprising Connections (you probably didn't know these)
- `server` --calls--> `syncBirthdays()`  [EXTRACTED]
  server/index.js → server/models/birthdayModel.js
- `getMyActiveAppraisal` --calls--> `fetchMyActiveAppraisal()`  [EXTRACTED]
  subsync/src/features/Appraisals/appraisalSlice.js → subsync/src/features/Appraisals/services/appraisalAPI.js
- `AdminAppraisalManager()` --calls--> `activatePeriod()`  [EXTRACTED]
  subsync/src/features/Appraisals/pages/AdminAppraisalManager.jsx → subsync/src/features/Appraisals/services/appraisalAPI.js
- `AdminAppraisalManager()` --calls--> `closePeriod()`  [EXTRACTED]
  subsync/src/features/Appraisals/pages/AdminAppraisalManager.jsx → subsync/src/features/Appraisals/services/appraisalAPI.js
- `AdminAppraisalManager()` --calls--> `createPeriod()`  [EXTRACTED]
  subsync/src/features/Appraisals/pages/AdminAppraisalManager.jsx → subsync/src/features/Appraisals/services/appraisalAPI.js

## Import Cycles
- 2-file cycle: `server/services/emailService.js -> server/services/paymentService.js -> server/services/emailService.js`

## Communities (110 total, 28 thin omitted)

### Community 0 - "Feature Views & Card UI"
Cohesion: 0.09
Nodes (77): Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, COUNTRY_CODES, CountrySelect (+69 more)

### Community 1 - "Icons, Badges & Mobile Nav"
Cohesion: 0.09
Nodes (40): class-variance-authority, lucide-react, react, Badge(), badgeVariants, labelVariants, Progress, TabsContent (+32 more)

### Community 2 - "CSV Export & Animations"
Cohesion: 0.09
Nodes (65): framer-motion, papaparse, react-router-dom, Hamster(), GenericTable(), Pagination(), SearchFilterForm(), Alert (+57 more)

### Community 3 - "Permissions & Quick Timer UI"
Cohesion: 0.10
Nodes (74): PermissionCheck(), PermissionGate(), Button, Checkbox, DialogContent, DialogDescription, DialogFooter(), DialogHeader() (+66 more)

### Community 4 - "Contacts & Helpdesk Tests"
Cohesion: 0.03
Nodes (31): bcrypt, searchPeopleController(), createContact(), createContactFromDcrController(), deleteContact(), getContactById(), getContactByIdController(), getContacts() (+23 more)

### Community 5 - "Command Palette & Date UI"
Cohesion: 0.09
Nodes (69): CommandPalette(), groupByCategory(), AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter(), AlertDialogHeader() (+61 more)

### Community 6 - "Appraisals, Dev & Projects API"
Cohesion: 0.05
Nodes (75): activatePeriod(), closePeriod(), createPeriod(), createTemplate(), deleteAppraisal(), deletePeriod(), deleteTemplate(), getMyActiveAppraisal() (+67 more)

### Community 7 - "Frontend Package Dependencies"
Cohesion: 0.03
Nodes (85): @capacitor/android, @capacitor/app, @capacitor/preferences, clsx, cmdk, dynaura, gsap, @gsap/react (+77 more)

### Community 8 - "Charts, Redux & Theme UI"
Cohesion: 0.08
Nodes (49): react-redux, recharts, ThemeToggle(), Skeleton(), TooltipContent, FONT_PRESETS, THEMES, ThemeContext (+41 more)

### Community 9 - "Backend Package Dependencies"
Cohesion: 0.04
Nodes (63): @bull-board/api, @bull-board/express, chartjs-node-canvas, colors, cors, exceljs, express, express-mysql-session (+55 more)

### Community 10 - "BullMQ Queues & CRM Sync"
Cohesion: 0.06
Nodes (47): bullmq, getCrmSyncLogs(), handleCrmEvent(), getCustomerDetails(), getCustomerDomains(), getCustomerServices(), getCustomerSubscriptions(), getCustomerSummary() (+39 more)

### Community 11 - "Phone & Country Select Inputs"
Cohesion: 0.08
Nodes (43): libphonenumber-js, react-phone-number-input, react-select, react-select-country-list, libphonenumber-js@^1.12.5, react-phone-number-input@^3.4.12, AddressSection(), CompanyDetails() (+35 more)

### Community 12 - "Knowledge Base API & SEO"
Cohesion: 0.07
Nodes (49): createArticleController(), createArticleFromDCRController(), createCategoryController(), deleteArticleController(), deleteCategoryController(), generateSitemapController(), getAllTagsController(), getArticleAnalyticsController() (+41 more)

### Community 13 - "Leave & Holiday Management API"
Cohesion: 0.08
Nodes (51): actionLeaveController(), adjustUserBalanceController(), applyLeaveController(), copyHolidaysNextYearController(), createHolidayController(), createLeaveTypeController(), deleteHolidayController(), deleteLeaveTypeController() (+43 more)

### Community 14 - "Data Tables & Hover Cards"
Cohesion: 0.16
Nodes (30): HoverCardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, BackupConfigurations() (+22 more)

### Community 15 - "Task Service & Controllers"
Cohesion: 0.08
Nodes (49): addChecklistController(), addCommentController(), changeTaskStatusController(), createTaskController(), deleteChecklistController(), deleteTaskAttachmentController(), deleteTaskController(), downloadTaskAttachmentController() (+41 more)

### Community 16 - "Payments & Email Previews"
Cohesion: 0.12
Nodes (44): previewEmailTemplateController(), getPaymentsLedgerController(), getPublicCheckoutDetailsController(), getSubscriptionCyclesController(), getSubscriptionPaymentLinkController(), razorpayWebhookController(), recordOfflinePaymentController(), verifyPublicPaymentController() (+36 more)

### Community 17 - "Opportunities & KB Image Uploads"
Cohesion: 0.08
Nodes (41): deleteArticleImageController(), getArticleImagesController(), reorderImagesController(), setFeaturedImageController(), uploadArticleImageController(), createOpportunityController(), createStatusController(), deleteOpportunityController() (+33 more)

### Community 18 - "Goals & Digest Services"
Cohesion: 0.09
Nodes (41): exportGoalsReport(), getActivityLogs(), getDashboardStats(), getGoalsList(), getSingleGoal(), patchProgress(), patchStatus(), postComment() (+33 more)

### Community 19 - "Customers & Domains API"
Cohesion: 0.09
Nodes (40): addCustomerContactController(), createCustomer(), customerDetailsByID(), fetchAllCustomerDetails(), fetchAllCustomers(), importCustomers(), searchByPhoneController(), updateCustomerDetails() (+32 more)

### Community 20 - "Navigation Bar & App Modules"
Cohesion: 0.10
Nodes (30): createCommandItems(), MobileBottomNav(), formatIp(), NavBar(), navItems, QuickTimerButton(), logoutUser, BirthdayNavWidget() (+22 more)

### Community 21 - "Product & Task Email Reports"
Cohesion: 0.11
Nodes (36): dotenv, dotenv@^16.4.5, sendAppraisalReminders(), triggerAppraisalActivationEmails(), injectOcsLogoIntoEmail(), sendEmail(), generateAdminMonthlyHoursHtml(), generateUserMonthlyHoursHtml() (+28 more)

### Community 22 - "Asset Management API"
Cohesion: 0.11
Nodes (39): assignAssetController(), createAssetController(), createAssetTypeController(), createCategoryController(), deleteAssetController(), deleteAssetTypeController(), deleteCategoryController(), getAllAssetsController() (+31 more)

### Community 23 - "Database Backup Service"
Cohesion: 0.11
Nodes (33): createBackupConfig(), deleteBackupConfig(), getBackupConfiguration(), getBackupConfigurations(), getBackupHistory(), updateBackupConfig(), createBackupConfiguration(), createBackupHistory() (+25 more)

### Community 24 - "Tax & Tax Groups API"
Cohesion: 0.13
Nodes (32): createTax(), createTaxGroupController(), deleteTax(), deleteTaxGroupController(), editTax(), getAllActiveTaxRates(), getAllTaxes(), getAllTaxGroupsController() (+24 more)

### Community 25 - "Admin Dashboard & Widgets API"
Cohesion: 0.13
Nodes (33): getAdminTabsController(), getAdminWidgetsController(), getDashboardConfigController(), getDashboardController(), getExpiredServicesController(), getProductivityTrendController(), getRenewalsController(), getRevenueBreakdownController() (+25 more)

### Community 26 - "Domain Details & Redux Slice"
Cohesion: 0.11
Nodes (24): Separator, fetchDomainById, DetailItem(), DomainDetails(), ErrorMessage(), MetaRow(), BasicDetailsSection(), DetailItem() (+16 more)

### Community 29 - "ESLint & Build Tooling"
Cohesion: 0.07
Nodes (31): autoprefixer, eslint, @eslint/js, eslint-plugin-react, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, postcss (+23 more)

### Community 30 - "Public Security & Rate Limiting"
Cohesion: 0.10
Nodes (24): ALLOWED_PUBLIC_FIELDS, configureCORS(), detectSuspiciousActivity(), logPublicAccess(), logSecurityEvent(), publicErrorHandler(), publicSecurityMiddleware(), sanitizeResponse() (+16 more)

### Community 31 - "Sidebar Folder Tree Hook"
Cohesion: 0.16
Nodes (30): buildId(), countFolders(), createFolderFromItems(), createFolderNode(), createItemNode(), deleteFolderAndRestoreItems(), findFolderByName(), flattenItemDescendants() (+22 more)

### Community 32 - "Birthday Experience API"
Cohesion: 0.14
Nodes (22): deleteBirthdayController(), getAllBirthdaysController(), getBirthdayByIdController(), getUpcomingBirthdaysController(), saveBirthdayController(), sendManualBirthdayWishController(), syncBirthdaysController(), getAdminSettings() (+14 more)

### Community 33 - "Android Broadcast Receivers"
Cohesion: 0.14
Nodes (3): BootReceiver, CallReceiver, CallTracker

### Community 34 - "DCR Reports & Service"
Cohesion: 0.15
Nodes (26): createDcr(), deleteDcr(), getDcrById(), getDcrDetailedReport(), getDcrList(), getDcrStats(), getDcrUsers(), getUserDcrStats() (+18 more)

### Community 35 - "Goal Master Lookup API"
Cohesion: 0.13
Nodes (24): getCategories(), getImpacts(), getStatuses(), postCategory(), postImpact(), postStatus(), putCategory(), putImpact() (+16 more)

### Community 36 - "Frontend Auth State & Utils"
Cohesion: 0.18
Nodes (22): authSlice, initialState, loginUser, storedUser, apiLoginUser(), useCapacitorAuth(), useTokenRefresh(), clearAuth() (+14 more)

### Community 37 - "Quick Tools API & Service"
Cohesion: 0.18
Nodes (24): createToolController(), deleteToolController(), getToolController(), listAllToolsController(), listToolsController(), previewUrlController(), updateToolController(), createTool() (+16 more)

### Community 38 - "RBAC Roles & Permissions API"
Cohesion: 0.19
Nodes (23): assignPermissionsController(), createRoleController(), deleteRoleController(), getUsersByRoleController(), listPermissionsController(), listRolesController(), updateRoleController(), getAllPermissions() (+15 more)

### Community 39 - "Accordion & SplitText UI"
Cohesion: 0.19
Nodes (18): SplitText(), AccordionContent, AccordionItem, AccordionTrigger, DisplayCustomer(), Home(), headers, reminders (+10 more)

### Community 40 - "Call Log Manager UI"
Cohesion: 0.18
Nodes (21): CallLogManager(), CallLogPrompt(), isValidName(), SENTINEL_NAMES, RecentCallsWidget(), createMockCall(), extractCountryCode(), formatPhoneNumber() (+13 more)

### Community 41 - "Android Overlay View Events"
Cohesion: 0.16
Nodes (3): CallOverlayService, AnimatorListenerAdapter, View.OnTouchListener

### Community 42 - "Chart.js & File Saver"
Cohesion: 0.18
Nodes (17): chart.js, file-saver, react-chartjs-2, chart.js@^4.4.6, file-saver@^2.0.5, react-chartjs-2@^5.2.0, CategorySelect(), CreateTaskModal() (+9 more)

### Community 43 - "Subscriptions & History API"
Cohesion: 0.18
Nodes (22): createSubscription(), deleteSubscriptionController(), getSubscriptionByIdController(), getSubscriptionHistoryController(), getSubscriptionsController(), previewReminderController(), addDaysToTimestamp(), compareSubscriptionData() (+14 more)

### Community 44 - "Appraisal Redux Slice"
Cohesion: 0.11
Nodes (24): appraisalSlice, createTemplate, deletePeriod, deleteSubmission, deleteTemplate, getPeriods, getTemplates, initialState (+16 more)

### Community 45 - "Notification Logs & Reminders"
Cohesion: 0.18
Nodes (18): getNotificationLogController(), listNotificationLogsController(), updateSubscriptionController(), getNotificationLogById(), getNotificationLogs(), isNotificationSent(), logFailedJob(), upsertNotificationLog() (+10 more)

### Community 46 - "Redux Store & Global Styles"
Cohesion: 0.10
Nodes (16): @reduxjs/toolkit, @reduxjs/toolkit@^2.8.2, store, ClickSpark(), createDomain, deleteDomain, domainSlice, fetchDomains (+8 more)

### Community 47 - "Call Logs & Directory API"
Cohesion: 0.20
Nodes (18): getCallLogsController(), logCallController(), resolveNumberController(), getDirectoryController(), lookupNumberController(), syncDirectoryController(), createPhoneDcrEntry(), getPhoneCallLogs() (+10 more)

### Community 48 - "Teams Management API"
Cohesion: 0.18
Nodes (21): assignUserToTeamController(), createTeamController(), deleteTeamController(), getAllTeamsController(), getTeamByIdController(), getTeamMembersController(), getTeamStatsController(), getUserTeamsController() (+13 more)

### Community 49 - "Time Tracking API"
Cohesion: 0.20
Nodes (21): createTimeEntryController(), deleteTimeEntryController(), getActiveTimerController(), getAllTimeEntriesController(), getTimeEntriesController(), getTimeEntryByIdController(), getTimeReportsController(), startTimerController() (+13 more)

### Community 50 - "ID Generation & Validation"
Cohesion: 0.28
Nodes (18): generateID(), isValidEmail(), isValidGSTIN(), isValidPhoneNumber(), normalizePhoneNumber(), addCustomer(), normalizeAddressValue(), sanitizeContactPersons() (+10 more)

### Community 51 - "Workbox Service Worker Routing"
Cohesion: 0.12
Nodes (12): addRoute(), cacheMatchIgnoreParams(), cacheWillUpdate(), canConstructResponseFromBodyStream(), copyResponse(), Deferred, generateURLVariations(), precache() (+4 more)

### Community 52 - "Collapsed Sidebar Navigation"
Cohesion: 0.20
Nodes (18): SidebarCollapsedNav(), SidebarItem(), SidebarSection(), collectFolderIds(), findParentFolderIds(), flattenCollapsedItems(), indexTree(), loadExpandedGroups() (+10 more)

### Community 53 - "App Root, Error Boundary & PWA"
Cohesion: 0.15
Nodes (11): App(), ErrorBoundary, InstallPrompt(), PermissionsProvider(), ThemeProvider(), CallDetector, syncContactsToNative(), useCallDetectionSync() (+3 more)

### Community 54 - "Excel & Insights Export API"
Cohesion: 0.22
Nodes (14): __dirname, downloadExportController(), exportInsightsController(), getExportStatusController(), tmpDir, generateExcelReport(), generatePdfReport(), generatePieChart() (+6 more)

### Community 55 - "Floating Calculator Widget"
Cohesion: 0.18
Nodes (10): Button(), CalculatorButtons(), CalculatorDisplay(), CurrencyConverter(), FloatingCalculator(), OPERATORS, useCalculator(), CURRENCIES (+2 more)

### Community 56 - "Permission Requests & Constants"
Cohesion: 0.19
Nodes (14): DEFAULT_ROLE_PERMISSIONS, PERMISSION_DEFINITIONS, PERMISSIONS, getLogs(), actionPermissionController(), applyPermissionController(), getAllPermissionsController(), getMyPermissionsController() (+6 more)

### Community 57 - "Axios & PDF Export"
Cohesion: 0.16
Nodes (14): axios, jspdf, jspdf-autotable, axios@^1.7.7, jspdf@^3.0.1, jspdf-autotable@^5.0.2, BrandLogo(), loadRazorpayScript() (+6 more)

### Community 58 - "Shadcn Components Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 59 - "Sidebar Flyout & Collapse"
Cohesion: 0.28
Nodes (10): SidebarCollapseButton(), SidebarFlyout(), SidebarGroup(), SidebarHeader(), FOLDER_ICONS, MATERIAL_TO_LUCIDE, SidebarIcon(), SidebarTooltip() (+2 more)

### Community 60 - "DCR Redux Slice"
Cohesion: 0.17
Nodes (15): dcrSlice, editDcrEntry, getDcrById, getDcrEntries, initialState, removeDcrEntry, createContactFromDcr(), createDcrEntry() (+7 more)

### Community 62 - "User Management API"
Cohesion: 0.26
Nodes (14): createUserController(), deleteUserController(), getallUsers(), getUser(), updateUserController(), isValidPassword(), assignUserToMultipleTeams(), removeUserFromAllTeams() (+6 more)

### Community 63 - "User Permission Overrides API"
Cohesion: 0.28
Nodes (14): batchSetUserOverridesController(), getUserOverridesController(), getUsersWithOverridesController(), removeAllUserOverridesController(), removeUserOverrideController(), setUserOverrideController(), getUserByUsername(), batchSetUserPermissionOverrides() (+6 more)

### Community 65 - "Workbox Precache Controller"
Cohesion: 0.17
Nodes (4): createCacheKey(), PrecacheController, printCleanupDetails(), WorkboxError

### Community 66 - "Workbox Strategy Handler"
Cohesion: 0.28
Nodes (4): executeQuotaErrorCallbacks(), StrategyHandler, timeout(), toRequest()

### Community 67 - "Release Guide Modal UI"
Cohesion: 0.24
Nodes (12): ReleaseGuideManager(), ReleaseGuideModal(), StepDots(), stepVariants, RELEASE_GUIDES, dismissGuide(), getActiveGuide(), getAppVersion() (+4 more)

### Community 68 - "Sidebar State & Persistence"
Cohesion: 0.22
Nodes (12): SideBar(), sidebarItems, loadCollapsedPreference(), saveCollapsedPreference(), SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_EXPANDED_WIDTH, useIsDesktop(), getMyActiveAppraisal (+4 more)

### Community 70 - "Post-Call Dialog & Capacitor"
Cohesion: 0.26
Nodes (9): @capacitor/core, @capacitor/core@^8.2.0, CallDetectorManager(), isValidName(), PostCallDialog(), SENTINEL_NAMES, addDcrEntry, useCallDetector() (+1 more)

### Community 71 - "Categories Management API"
Cohesion: 0.27
Nodes (12): createCategoryController(), deleteCategoryController(), getAllCategoriesController(), getCategoryByIdController(), getCategoryStatsController(), updateCategoryController(), createCategory(), deleteCategory() (+4 more)

### Community 72 - "Payment Terms API"
Cohesion: 0.27
Nodes (12): createPaymentTerm(), deletePaymentTermById(), getPaymentTerm(), getPaymentTerms(), setDefaultPaymentTerm(), updatePaymentTermById(), addPaymentTerm(), deletePaymentTerm() (+4 more)

### Community 74 - "Email Templates API"
Cohesion: 0.35
Nodes (10): deleteEmailTemplateController(), getEmailTemplateController(), listEmailTemplatesController(), updateEmailTemplateController(), upsertEmailTemplateController(), deleteEmailTemplate(), getEmailTemplateById(), getEmailTemplates() (+2 more)

### Community 75 - "Item Groups API"
Cohesion: 0.38
Nodes (10): createItemGroupController(), deleteItemGroupController(), getAllItemGroupsController(), getItemGroupByIdController(), updateItemGroupController(), createItemGroup(), deleteItemGroup(), getAllItemGroups() (+2 more)

### Community 76 - "Daily Time Tracking Reports"
Cohesion: 0.40
Nodes (9): formatDate(), generateCharts(), generateEmailHTML(), processUserReport(), sendDailyTimeTrackingReports(), sendNoTimeLoggedEmail(), sendUserDailyTimeTrackingReport(), trigger() (+1 more)

### Community 80 - "Splash Screen & Festival Themes"
Cohesion: 0.40
Nodes (7): SplashScreen(), LoginPage(), festivals, getActiveFestival(), getFestivalDates(), getFestivalDateString(), getRememberMe()

### Community 81 - "Sortable Opportunity Cards"
Cohesion: 0.33
Nodes (8): @dnd-kit/sortable, @dnd-kit/utilities, @dnd-kit/sortable@^10.0.0, @dnd-kit/utilities@^3.2.2, OpportunityCard(), DroppableColumn(), OpportunityPipelineView(), SortableCard()

### Community 82 - "Detailed Reports & Insights"
Cohesion: 0.47
Nodes (6): exportEntriesController(), getDetailedReportsController(), getDetailedReports(), getEntriesForExport(), compileUsersInsights(), generateUserInsights()

### Community 83 - "Email HTML Verification Script"
Cohesion: 0.28
Nodes (8): formatDate(), generateEmailHTML(), html, minutesToTime(), mockCharts, mockEntries, mockReportDate, mockUser

### Community 84 - "Workbox Navigation & RegExp Routes"
Cohesion: 0.28
Nodes (4): NavigationRoute, RegExpRoute, registerRoute(), Route

### Community 86 - "Task Kanban Drag-and-Drop"
Cohesion: 0.36
Nodes (7): @dnd-kit/core, @dnd-kit/core@^6.3.1, COLUMNS, KanbanCard(), KanbanColumn(), priorityColors, TaskKanbanView()

### Community 88 - "Public Quotes Controller"
Cohesion: 0.48
Nodes (6): FALLBACK_QUOTES, fetchFromDummyJson(), fetchFromFavQs(), getPublicQuote(), quotePool, sanitizeText()

### Community 89 - "Auth Middleware & Public Routes"
Cohesion: 0.52
Nodes (5): authorize(), isAuthenticated(), getUserAuthProfile(), router, buildUserContext()

### Community 90 - "Workbox Precache Install Plugin"
Cohesion: 0.29
Nodes (3): _nestedGroup(), PrecacheInstallReportPlugin, printInstallDetails()

### Community 92 - "Frontend NPM Scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 93 - "Capacitor CLI Config"
Cohesion: 0.50
Nodes (3): @capacitor/cli, config, @capacitor/cli@^8.2.0

## Knowledge Gaps
- **1 isolated node(s):** `OCS BOP Web Entry (index.html)`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 404 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `toast()` connect `Icons, Badges & Mobile Nav` to `Feature Views & Card UI`, `CSV Export & Animations`, `Permissions & Quick Timer UI`, `Contacts & Helpdesk Tests`, `Command Palette & Date UI`, `Charts, Redux & Theme UI`, `Phone & Country Select Inputs`, `Data Tables & Hover Cards`, `Navigation Bar & App Modules`, `Domain Details & Redux Slice`, `Call Log Manager UI`, `Chart.js & File Saver`, `Redux Store & Global Styles`, `App Root, Error Boundary & PWA`, `Axios & PDF Export`, `Sidebar State & Persistence`, `Post-Call Dialog & Capacitor`, `Splash Screen & Festival Themes`, `Sortable Opportunity Cards`, `Toast Notification Helpers`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **What connects `OCS BOP Web Entry (index.html)` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Feature Views & Card UI` be split into smaller, more focused modules?**
  _Cohesion score 0.08809055118110236 - nodes in this community are weakly interconnected._
- **Why does `appDB` connect `Contacts & Helpdesk Tests` to `Appraisals, Dev & Projects API`, `BullMQ Queues & CRM Sync`, `Knowledge Base API & SEO`, `Leave & Holiday Management API`, `Task Service & Controllers`, `Payments & Email Previews`, `Opportunities & KB Image Uploads`, `Goals & Digest Services`, `Customers & Domains API`, `Product & Task Email Reports`, `Asset Management API`, `Database Backup Service`, `Tax & Tax Groups API`, `Admin Dashboard & Widgets API`, `Public Security & Rate Limiting`, `Birthday Experience API`, `DCR Reports & Service`, `Goal Master Lookup API`, `Quick Tools API & Service`, `RBAC Roles & Permissions API`, `Subscriptions & History API`, `Notification Logs & Reminders`, `Call Logs & Directory API`, `Teams Management API`, `Time Tracking API`, `ID Generation & Validation`, `Permission Requests & Constants`, `User Management API`, `User Permission Overrides API`, `Appraisal Data Model`, `Categories Management API`, `Payment Terms API`, `Email Templates API`, `Item Groups API`, `Detailed Reports & Insights`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `Icons, Badges & Mobile Nav` be split into smaller, more focused modules?**
  _Cohesion score 0.08526383526383527 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Icons, Badges & Mobile Nav` to `Feature Views & Card UI`, `CSV Export & Animations`, `Permissions & Quick Timer UI`, `Command Palette & Date UI`, `Frontend Package Dependencies`, `Charts, Redux & Theme UI`, `Phone & Country Select Inputs`, `Data Tables & Hover Cards`, `Navigation Bar & App Modules`, `Domain Details & Redux Slice`, `Sidebar Folder Tree Hook`, `Frontend Auth State & Utils`, `Accordion & SplitText UI`, `Call Log Manager UI`, `Chart.js & File Saver`, `Redux Store & Global Styles`, `Collapsed Sidebar Navigation`, `App Root, Error Boundary & PWA`, `Floating Calculator Widget`, `Axios & PDF Export`, `Sidebar Flyout & Collapse`, `Release Guide Modal UI`, `Sidebar State & Persistence`, `Post-Call Dialog & Capacitor`, `Splash Screen & Festival Themes`, `Sortable Opportunity Cards`, `Task Kanban Drag-and-Drop`, `Visually Hidden UI Component`, `Mobile Viewport Hook`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `CSV Export & Animations` be split into smaller, more focused modules?**
  _Cohesion score 0.09275260095221301 - nodes in this community are weakly interconnected._