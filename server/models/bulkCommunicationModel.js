import appDB from "../db/subsyncDB.js";
import { generateID } from "../middlewares/generateID.js";

/**
 * Build SQL WHERE clause for audience filtering across customers, subscriptions, and subscription_items.
 */
function buildAudienceWhere(filters = {}) {
  const {
    services = [],
    domainQuery = "",
    statuses = [],
    includeArchived = false,
    search = "",
    customerIds = [],
    excludedCustomerIds = [],
  } = filters;

  const whereClauses = [
    "c.primary_email IS NOT NULL",
    "TRIM(c.primary_email) <> ''",
  ];
  const params = [];

  if (!includeArchived) {
    whereClauses.push("s.archived_at IS NULL");
  }

  if (Array.isArray(services) && services.length > 0) {
    const placeholders = services.map(() => "?").join(", ");
    whereClauses.push(
      `EXISTS (
        SELECT 1 FROM subscription_items si
        WHERE si.sub_id = s.sub_id AND si.service_name IN (${placeholders})
      )`
    );
    params.push(...services);
  }

  if (domainQuery && domainQuery.trim()) {
    whereClauses.push("s.domain_name LIKE ?");
    params.push(`%${domainQuery.trim()}%`);
  }

  if (Array.isArray(statuses) && statuses.length > 0) {
    const statusConditions = [];
    for (const st of statuses) {
      if (st === "Renewed") {
        statusConditions.push("s.status = 'renewed'");
      } else if (st === "Expired") {
        statusConditions.push("(s.status <> 'renewed' AND DATEDIFF(s.end_date, CURDATE()) < 0)");
      } else if (st === "Soon Expiring") {
        statusConditions.push("(s.status <> 'renewed' AND DATEDIFF(s.end_date, CURDATE()) BETWEEN 0 AND 30)");
      } else if (st === "Active") {
        statusConditions.push("(s.status <> 'renewed' AND DATEDIFF(s.end_date, CURDATE()) > 30)");
      }
    }
    if (statusConditions.length > 0) {
      whereClauses.push(`(${statusConditions.join(" OR ")})`);
    }
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push("(c.display_name LIKE ? OR c.primary_email LIKE ? OR s.domain_name LIKE ?)");
    params.push(term, term, term);
  }

  if (Array.isArray(customerIds) && customerIds.length > 0) {
    const placeholders = customerIds.map(() => "?").join(", ");
    whereClauses.push(`c.customer_id IN (${placeholders})`);
    params.push(...customerIds);
  }

  if (Array.isArray(excludedCustomerIds) && excludedCustomerIds.length > 0) {
    const placeholders = excludedCustomerIds.map(() => "?").join(", ");
    whereClauses.push(`c.customer_id NOT IN (${placeholders})`);
    params.push(...excludedCustomerIds);
  }

  return { whereSql: whereClauses.join(" AND "), params };
}

export async function getBulkVendors({ vendorIds = [], search = "", excludedVendorIds = [] } = {}) {
  const whereClauses = [
    "v.primary_email IS NOT NULL",
    "TRIM(v.primary_email) <> ''",
    "v.vendor_status = 'Active'",
  ];
  const params = [];

  if (Array.isArray(vendorIds) && vendorIds.length > 0) {
    const placeholders = vendorIds.map(() => "?").join(", ");
    whereClauses.push(`v.vendor_id IN (${placeholders})`);
    params.push(...vendorIds);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push("(v.display_name LIKE ? OR v.company_name LIKE ? OR v.primary_email LIKE ?)");
    params.push(term, term, term);
  }

  if (Array.isArray(excludedVendorIds) && excludedVendorIds.length > 0) {
    const placeholders = excludedVendorIds.map(() => "?").join(", ");
    whereClauses.push(`v.vendor_id NOT IN (${placeholders})`);
    params.push(...excludedVendorIds);
  }

  const [rows] = await appDB.query(
    `
    SELECT
      v.vendor_id,
      v.vendor_id AS customer_id,
      COALESCE(NULLIF(v.display_name, ''), NULLIF(v.company_name, ''), CONCAT_WS(' ', v.first_name, v.last_name)) AS customer_name,
      v.company_name,
      v.primary_email,
      v.secondary_email,
      '' AS domains,
      'Vendor' AS services,
      0 AS matching_subscriptions,
      'vendor' AS recipient_type
    FROM vendors v
    WHERE ${whereClauses.join(" AND ")}
    ORDER BY customer_name ASC
    `,
    params
  );

  return rows;
}

export async function getAllActiveVendorsForFilter() {
  const [rows] = await appDB.query(`
    SELECT
      v.vendor_id,
      COALESCE(NULLIF(v.display_name, ''), NULLIF(v.company_name, ''), CONCAT_WS(' ', v.first_name, v.last_name)) AS vendor_name,
      v.company_name,
      v.primary_email
    FROM vendors v
    WHERE v.primary_email IS NOT NULL
      AND TRIM(v.primary_email) <> ''
      AND v.vendor_status = 'Active'
    ORDER BY vendor_name ASC
  `);
  return rows;
}

export async function getAllActiveCustomersForFilter() {
  const [rows] = await appDB.query(`
    SELECT
      c.customer_id,
      COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), CONCAT_WS(' ', c.first_name, c.last_name)) AS customer_name,
      c.primary_email
    FROM customers c
    WHERE c.primary_email IS NOT NULL
      AND TRIM(c.primary_email) <> ''
    ORDER BY customer_name ASC
  `);
  return rows;
}

export async function getBulkAudience(filters = {}) {
  const {
    recipientType = "customers",
    audienceMode = "filtered",
    services = [],
    domainQuery = "",
    statuses = [],
    includeArchived = false,
    search = "",
    customerIds = [],
    excludedCustomerIds = [],
    vendorIds = [],
    excludedVendorIds = [],
    explicitSelection = false,
  } = filters;

  const includeCustomers =
    (recipientType === "customers" || recipientType === "both") &&
    (!explicitSelection || (Array.isArray(customerIds) && customerIds.length > 0));
  const includeVendors =
    (recipientType === "vendors" || recipientType === "both") &&
    (!explicitSelection || (Array.isArray(vendorIds) && vendorIds.length > 0));

  let customerRows = [];
  if (includeCustomers) {
    if (audienceMode === "all") {
      const whereClauses = [
        "c.primary_email IS NOT NULL",
        "TRIM(c.primary_email) <> ''",
      ];
      const params = [];

      if (search && search.trim()) {
        const term = `%${search.trim()}%`;
        whereClauses.push("(c.display_name LIKE ? OR c.primary_email LIKE ? OR s.domain_name LIKE ?)");
        params.push(term, term, term);
      }

      if (Array.isArray(customerIds) && customerIds.length > 0) {
        const placeholders = customerIds.map(() => "?").join(", ");
        whereClauses.push(`c.customer_id IN (${placeholders})`);
        params.push(...customerIds);
      }

      if (Array.isArray(excludedCustomerIds) && excludedCustomerIds.length > 0) {
        const placeholders = excludedCustomerIds.map(() => "?").join(", ");
        whereClauses.push(`c.customer_id NOT IN (${placeholders})`);
        params.push(...excludedCustomerIds);
      }

      const query = `
        SELECT
          c.customer_id,
          c.display_name AS customer_name,
          c.primary_email,
          c.secondary_email,
          GROUP_CONCAT(DISTINCT NULLIF(TRIM(s.domain_name), '') ORDER BY s.domain_name SEPARATOR ', ') AS domains,
          GROUP_CONCAT(DISTINCT si.service_name ORDER BY si.service_name SEPARATOR ', ') AS services,
          COUNT(DISTINCT s.sub_id) AS matching_subscriptions,
          'customer' AS recipient_type
        FROM customers c
        LEFT JOIN subscriptions s ON s.customer_id = c.customer_id
        LEFT JOIN subscription_items si ON si.sub_id = s.sub_id
        WHERE ${whereClauses.join(" AND ")}
        GROUP BY c.customer_id, c.display_name, c.primary_email, c.secondary_email
        ORDER BY c.display_name ASC
      `;
      const [rows] = await appDB.query(query, params);
      customerRows = rows;
    } else {
      const { whereSql, params } = buildAudienceWhere(filters);

      const query = `
        SELECT
          c.customer_id,
          c.display_name AS customer_name,
          c.primary_email,
          c.secondary_email,
          GROUP_CONCAT(DISTINCT NULLIF(TRIM(s.domain_name), '') ORDER BY s.domain_name SEPARATOR ', ') AS domains,
          GROUP_CONCAT(DISTINCT si.service_name ORDER BY si.service_name SEPARATOR ', ') AS services,
          COUNT(DISTINCT s.sub_id) AS matching_subscriptions,
          'customer' AS recipient_type
        FROM subscriptions s
        JOIN customers c ON s.customer_id = c.customer_id
        LEFT JOIN subscription_items si ON si.sub_id = s.sub_id
        WHERE ${whereSql}
        GROUP BY c.customer_id, c.display_name, c.primary_email, c.secondary_email
        ORDER BY c.display_name ASC
      `;

      const [rows] = await appDB.query(query, params);
      customerRows = rows;
    }
  }

  let vendorRows = [];
  if (includeVendors) {
    vendorRows = await getBulkVendors({
      vendorIds,
      search,
      excludedVendorIds,
    });
  }

  return [...customerRows, ...vendorRows];
}

export async function getDistinctSubscribedServices() {
  const [rows] = await appDB.query(`
    SELECT DISTINCT si.service_name
    FROM subscription_items si
    WHERE si.service_name IS NOT NULL AND TRIM(si.service_name) <> ''
    ORDER BY si.service_name ASC
  `);
  return rows.map((r) => r.service_name);
}

export async function createCampaign({ subject, bodyHtml, templateKey = null, filters = {}, totalCount = 0, createdBy = null }) {
  const campaignId = await generateID("CMP");
  await appDB.query(
    `INSERT INTO bulk_campaigns (campaign_id, subject, body_html, template_key, filters_json, total_count, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, 'queued', ?)`,
    [campaignId, subject, bodyHtml, templateKey, JSON.stringify(filters), totalCount, createdBy]
  );
  return campaignId;
}

export async function updateCampaignStatus(campaignId, { status, sentCount, failedCount, completed = false }) {
  const fields = ["status = ?"];
  const params = [status];

  if (typeof sentCount === "number") {
    fields.push("sent_count = ?");
    params.push(sentCount);
  }
  if (typeof failedCount === "number") {
    fields.push("failed_count = ?");
    params.push(failedCount);
  }
  if (completed) {
    fields.push("completed_at = NOW()");
  }

  params.push(campaignId);
  await appDB.query(`UPDATE bulk_campaigns SET ${fields.join(", ")} WHERE campaign_id = ?`, params);
}

export async function logCampaignRecipient({ campaignId, customerId, email, status, errorMessage = null }) {
  await appDB.query(
    `INSERT INTO bulk_campaign_recipients (campaign_id, customer_id, email, status, error_message)
     VALUES (?, ?, ?, ?, ?)`,
    [campaignId, customerId, email, status, errorMessage]
  );
}

export async function listCampaigns(options = {}) {
  const isNumericArg = typeof options === "number" || typeof options === "string";
  const page = isNumericArg ? 1 : Math.max(1, parseInt(options.page, 10) || 1);
  const limit = isNumericArg
    ? Math.max(1, parseInt(options, 10) || 50)
    : Math.min(100, Math.max(1, parseInt(options.limit, 10) || 10));
  const search = !isNumericArg && typeof options.search === "string" ? options.search.trim() : "";
  const offset = (page - 1) * limit;

  const whereClauses = [];
  const params = [];

  if (search) {
    whereClauses.push("(c.subject LIKE ? OR c.created_by LIKE ? OR c.campaign_id LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const [[{ total }]] = await appDB.query(
    `SELECT COUNT(*) AS total FROM bulk_campaigns c ${whereSql}`,
    params
  );

  const [rows] = await appDB.query(
    `SELECT c.campaign_id, c.subject, c.template_key, c.filters_json, c.total_count,
            CASE
              WHEN c.failed_count = 0 AND COALESCE(el_fail.failed_log_count, 0) > 0
              THEN GREATEST(0, c.total_count - COALESCE(el_fail.failed_log_count, 0))
              ELSE c.sent_count
            END AS sent_count,
            GREATEST(c.failed_count, COALESCE(el_fail.failed_log_count, 0)) AS failed_count,
            c.status, c.created_by, c.created_at, c.completed_at
     FROM bulk_campaigns c
     LEFT JOIN (
       SELECT template_key, COUNT(*) AS failed_log_count
       FROM email_logs
       WHERE source = 'bulk_communication' AND status = 'failed' AND template_key LIKE 'bulk_campaign_%'
       GROUP BY template_key
     ) el_fail ON el_fail.template_key = CONCAT('bulk_campaign_', c.campaign_id)
     ${whereSql}
     ORDER BY c.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const totalRecords = Number(total) || 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));

  return {
    campaigns: rows,
    pagination: {
      totalRecords,
      totalPages,
      currentPage: page,
      limit,
    },
  };
}

export async function getCampaignDetails(campaignId) {
  const [[campaign]] = await appDB.query(
    `SELECT * FROM bulk_campaigns WHERE campaign_id = ?`,
    [campaignId]
  );
  if (!campaign) return null;

  const [recipients] = await appDB.query(
    `SELECT r.*, c.display_name AS customer_name
     FROM bulk_campaign_recipients r
     LEFT JOIN customers c ON c.customer_id = r.customer_id
     WHERE r.campaign_id = ?
     ORDER BY r.id DESC`,
    [campaignId]
  );

  return { campaign, recipients };
}

export async function getCampaignById(campaignId) {
  const [[campaign]] = await appDB.query(
    `SELECT * FROM bulk_campaigns WHERE campaign_id = ?`,
    [campaignId]
  );
  return campaign || null;
}

export async function getProcessedCampaignEmails(campaignId) {
  const [rows] = await appDB.query(
    `SELECT LOWER(TRIM(email)) AS email FROM bulk_campaign_recipients WHERE campaign_id = ?`,
    [campaignId]
  );
  return new Set((rows || []).map((r) => r.email).filter(Boolean));
}

export async function getFailedCampaignRecipients(campaignId) {
  const [rows] = await appDB.query(
    `SELECT r.id, r.campaign_id, r.customer_id, r.email AS primary_email, r.status, r.error_message,
            COALESCE(NULLIF(c.display_name, ''), NULLIF(v.display_name, ''), NULLIF(v.company_name, ''), 'Customer') AS customer_name,
            CASE WHEN v.vendor_id IS NOT NULL AND c.customer_id IS NULL THEN 'vendor' ELSE 'customer' END AS recipient_type
     FROM bulk_campaign_recipients r
     LEFT JOIN customers c ON c.customer_id = r.customer_id
     LEFT JOIN vendors v ON v.vendor_id = r.customer_id
     WHERE r.campaign_id = ? AND r.status = 'failed'
     ORDER BY r.id ASC`,
    [campaignId]
  );

  if (rows.length > 0) {
    return rows;
  }

  // Fallback for campaigns sent before sent/failed status tracking was fixed:
  // check email_logs for failed deliveries tied to this campaign
  const [logRows] = await appDB.query(
    `SELECT NULL AS id, ? AS campaign_id, el.customer_id, el.recipient_email AS primary_email,
            'failed' AS status, el.error AS error_message,
            COALESCE(c.display_name, 'Customer') AS customer_name,
            'customer' AS recipient_type
     FROM email_logs el
     LEFT JOIN customers c ON c.customer_id = el.customer_id
     WHERE el.template_key = ? AND el.source = 'bulk_communication' AND el.status = 'failed'
     ORDER BY el.id ASC`,
    [campaignId, `bulk_campaign_${campaignId}`]
  );

  return logRows;
}

export async function updateCampaignRecipientStatus({ id, status, errorMessage = null }) {
  await appDB.query(
    `UPDATE bulk_campaign_recipients
     SET status = ?, error_message = ?, sent_at = NOW()
     WHERE id = ?`,
    [status, errorMessage, id]
  );
}

export async function recalculateCampaignStats(campaignId) {
  await appDB.query(
    `UPDATE bulk_campaigns
     SET sent_count = (SELECT COUNT(*) FROM bulk_campaign_recipients WHERE campaign_id = ? AND status = 'sent'),
         failed_count = (SELECT COUNT(*) FROM bulk_campaign_recipients WHERE campaign_id = ? AND status = 'failed'),
         status = CASE
           WHEN (SELECT COUNT(*) FROM bulk_campaign_recipients WHERE campaign_id = ? AND status = 'sent') = 0
            AND (SELECT COUNT(*) FROM bulk_campaign_recipients WHERE campaign_id = ? AND status = 'failed') > 0
           THEN 'failed'
           ELSE 'completed'
         END,
         completed_at = NOW()
     WHERE campaign_id = ?`,
    [campaignId, campaignId, campaignId, campaignId, campaignId]
  );
}
