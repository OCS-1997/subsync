/**
 * PATCH GUIDES REGISTRY
 * =====================
 * Add a new entry here for each patch that should show a guide.
 *
 * How to add a new guide for the next patch:
 * 1. Bump the version in package.json (e.g. "1.1.0")
 * 2. Add a new object to RELEASE_GUIDES below with a unique `id`
 *    and a `version` that matches the new package.json version.
 * 3. Ship — the guide will appear once for every user on first load
 *    of that version, then never again after they dismiss it.
 *
 * Guide ID convention: "<version>-<slug>"
 *   e.g. "1.0.0-sidebar-folders"
 *
 * If you register two guides with the same version string, a warning
 * is logged in development and only the first one will be shown.
 */

/** @type {import('./releaseGuideService').ReleaseGuide[]} */
export const RELEASE_GUIDES = [
  
  {
    id: '1.0.0-sidebar-folders',
    version: '1.0.0',
    title: "What's New in 1.0",
    description: 'Here are the highlights from this release.',
    steps: [
      {
        id: 'step-sidebar-folders',
        title: '📁 Sidebar Folders',
        body: 'Drag any sidebar item onto another item to group them into a folder. Drop it outside a folder to move it back.',
      },
      {
        id: 'step-command-palette',
        title: '⌨️ Command Palette',
        body: 'Press Ctrl+K (or Cmd+K on Mac) anywhere in the app to instantly jump to any page or action.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.1.0-help-downloads',
    version: '2.1.0',
    title: "What's New in 2.1.0",
    description: 'Major UI overhaul and mobile accessibility improvements.',
    steps: [
      {
        id: 'step-help-center',
        title: '🆘 Revamped Help Center',
        body: 'A faster, cleaner, and searchable help page. High-performance design that fixes previous navigation issues.',
      },
      {
        id: 'step-mobile-downloads',
        title: '📱 Public Mobile Download',
        body: 'A dedicated public page at /app/download with an easy 6-step installation guide and QR code for mobile setup.',
      },
      {
        id: 'step-command-palette-directory',
        title: '📞 Phone Directory Integration',
        body: 'Access the Phone Directory instantly from the Command Palette (Ctrl+K). Search callers and logs without leaving your current page.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.3.0-views',
    version: '2.3.0',
    title: "What's New in 2.3.0",
    description: 'Dynamic reporting dashboards, interactive pipeline views, and integrations.',
    steps: [
      {
        id: 'step-opportunities-views',
        title: '📊 Opportunities Views',
        body: 'Seamlessly toggle between Pipeline (Kanban) and List views to manage deals. Planned services can now be integrated with autofilled estimated prices.',
      },
      {
        id: 'step-reporting-dashboard',
        title: '⏱️ Time Tracking Reports',
        body: 'A powerful new reporting dashboard with advanced calendar filtering, dedicated admin tracking tables, and Excel/PDF data export support.',
      },
      {
        id: 'step-helpdesk-view',
        title: '🔌 Helpdesk Integrations',
        body: 'A dedicated settings view to configure webhook endpoints, view logs, and monitor background queues.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.4.0-tasks-leaves-goals',
    version: '2.4.0',
    title: "What's New in 2.4.0",
    description: 'Tasks Kanban module, Leaves & Permissions system, Goals tracking, and Interactive Birthday Experience.',
    steps: [
      {
        id: 'step-tasks-module',
        title: '📋 Tasks & Kanban Management',
        body: 'Interactive task management with Kanban boards, sub-task breakdowns, granular role permissions, and productivity analytics.',
      },
      {
        id: 'step-leaves-management',
        title: '🌴 Leave & Self-Service Management',
        body: 'Comprehensive leave management system for request submissions, approval workflows, balance tracking, and policy controls.',
      },
      {
        id: 'step-goals-module',
        title: '🎯 Goals & Milestone Tracking',
        body: 'Define and track organizational and team goals with milestone progress bars and dedicated master configuration.',
      },
      {
        id: 'step-birthday-experience',
        title: '🎂 Birthday Celebrations',
        body: 'Interactive birthday widget and celebrations dashboard to highlight team member birthdays and foster engagement.',
      },
      {
        id: 'step-bop-sync',
        title: '🔄 BOP Webhook Sync & Service Credits',
        body: 'Real-time BOP event synchronization with background queue processing and service credit tracking.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.5.0-appraisals-revamp',
    version: '2.5.0',
    title: "What's New in 2.5.0",
    description: 'Performance Appraisals revamp, clean everyday language, standard page navigation, and simplified workflows.',
    steps: [
      {
        id: 'step-appraisals-overview',
        title: '📈 Revamped Appraisals & Overview Stats',
        body: 'A redesigned performance appraisal hub with live overview cards for active periods, closed periods, and form templates.',
      },
      {
        id: 'step-simple-language',
        title: '✨ Plain, Everyday Language',
        body: 'Replaced heavy corporate jargon with simple, natural language across all question forms, review periods, and employee questionnaires.',
      },
      {
        id: 'step-page-header-breadcrumbs',
        title: '🧭 Standard Page Headers & Breadcrumbs',
        body: 'Integrated standard PageHeader navigation with breadcrumb trails and quick actions consistent with other core pages.',
      },
      {
        id: 'step-form-builder',
        title: '📝 Simplified Question Form Builder',
        body: 'Customize review questions, pick answer types (short text, long text, number), preview employee forms, and duplicate templates in one click.',
      },
      {
        id: 'step-clear-dialogs',
        title: '🗑️ Clear & Simple Delete Dialogs',
        body: 'Transparent confirmation dialogs for deleting periods, form templates, and submissions without confusing technical jargon.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.6.0-razorpay-payments',
    version: '2.6.0',
    title: "What's New in 2.6.0",
    description: 'Razorpay payment gateway integration, loginless renewal checkout, automated billing cycles, and instant PDF receipts.',
    steps: [
      {
        id: 'step-razorpay-checkout',
        title: '💳 Loginless Payment Portal (pay.ocs365.in)',
        body: 'Customers can now review itemized invoices and pay securely via Credit/Debit Card, NetBanking, or UPI using tamper-proof, time-bound links—no login required.',
      },
      {
        id: 'step-billing-cycles',
        title: '🔄 Automated Cycle & Payment Tracking',
        body: 'Every renewal creates a tracked billing cycle and payment ledger entry. Successful payments and Razorpay webhooks automatically roll over subscription dates and clear pending reminders.',
      },
      {
        id: 'step-email-payment-links',
        title: '📧 Smart Reminder Email Payment Links',
        body: 'Scheduled and manual reminder emails now include a prominent "Pay & Renew Now" button, the {{payment_url}} / {{payment_button}} template variables, and the OCS logo on all outgoing mails.',
      },
      {
        id: 'step-pdf-receipts',
        title: '🧾 Instant 1-Page PDF Receipts',
        body: 'After payment, customers see an animated receipt confirmation and can download a clean, 1-page A4 PDF payment receipt with full tax and gateway fee breakdown.',
      },
      {
        id: 'step-hamster-loader',
        title: '🐹 Clean Splash & Login Loading',
        body: 'Streamlined the initial splash and sign-in loading screens to display a centered hamster animation without shifting page layouts.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.7.0-bulk-communication',
    version: '2.7.0',
    title: "What's New in 2.7.0",
    description: 'Introducing the Bulk Communication module under Marketing.',
    steps: [
      {
        id: 'step-bulk-audience',
        title: '🎯 Target Any Audience',
        body: 'Filter customers by subscribed services (e.g., Google Workspace), domain/TLD (e.g., .ai), subscription status, or select All Customers at once.',
      },
      {
        id: 'step-bulk-compose',
        title: '✉️ Gmail-Style Rich Text Composer',
        body: 'Compose formatted emails visually with Bold, Italic, Lists, Links, live preview, and personalization variables like {{customer_name}} and {{domain_name}}.',
      },
      {
        id: 'step-bulk-send',
        title: '🚀 Safe Batched Delivery & History',
        body: 'Send a test email first, then dispatch campaigns in throttled background batches with full delivery tracking in Sent Campaigns.',
      },
    ],
    autoShow: true,
  },

  {
    id: '2.8.0-profile-avatars-and-holidays',
    version: '2.8.0',
    title: "What's New in 2.8.0",
    description: 'Profile Photo Uploads with interactive framing, avatars across the app, and Holiday-Linked Login Themes.',
    steps: [
      {
        id: 'step-profile-avatar-upload',
        title: '📸 Profile Photo Upload, Frame & Trim',
        body: 'Highlight: Upload your own profile photo in My Profile & Settings with interactive drag-to-frame, zoom, and rotate controls. Photos are compressed locally and displayed across the Navbar, User Management, Tasks, and Opportunities—tap any avatar to view it full-size!',
      },
      {
        id: 'step-holiday-linked-themes',
        title: '🎨 Holiday-Linked Login Themes',
        body: 'Login screen themes are now linked directly to company holidays in Leaves & Permissions. Pick a Login Theme on any holiday and it activates automatically on that date.',
      },
      {
        id: 'step-holidays-ui-revamp',
        title: '📅 Revamped Holidays & Cards UI',
        body: 'Refreshed Holiday Cards with upcoming countdowns, filter pills, search, an optional Monthly Calendar view, and cleaner Add/Edit forms.',
      },
      {
        id: 'step-show-password',
        title: '👁️ Password Visibility Toggle',
        body: 'Added show/hide password toggles in User Management when creating or updating user accounts.',
      },
    ],
    autoShow: true,
  },
];
