# Changelog

## [2.7.0] - 2026-12-15
### Added
- **Bulk Communication Module** (under **Marketing** in the sidebar):
  - **3-Step Gmail-Style Workflow**: Audience selection → Rich Text Compose → Review & Send.
  - **Audience Filtering**: Target **All Customers** or filter by subscribed **Services** (e.g., Google Workspace), **Domain / TLD** (e.g., `.ai`), and **Subscription Status**, with per-customer exclude checkboxes.
  - **WYSIWYG Rich Text Composer**: Visual formatting toolbar (Bold, Italic, Underline, Lists, Links), live preview toggle, and personalization variables (`{{customer_name}}`, `{{domain_name}}`, `{{service_name}}`).
  - **Safe Background Batching**: Sends in throttled batches of 20 with per-recipient delivery logging (`bulk_campaigns` and `bulk_campaign_recipients` tables).
  - **RBAC Permissions**: Added `bulk_communication.view` and `bulk_communication.send` with migration (`20261215_bulk_communication.sql` & `.js`) assigning access to `admin`.
  - **Toast Notifications**: Integrated `@/utils/toast` for test emails and campaign dispatch feedback.
