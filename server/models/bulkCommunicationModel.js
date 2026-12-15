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

  if (Array.isArray(excludedCustomerIds) && excludedCustomerIds.length > 0) {
    const placeholders = excludedCustomerIds.map(() => "?").join(", ");
    whereClauses.push(`c.customer_id NOT IN (${placeholders})`);
    params.push(...excludedCustomerIds);
  }

  return { whereSql: whereClauses.join(" AND "), params };
}

export async function getBulkAudience(filters = {}) {
  const {
    audienceMode = "filtered",
    services = [],
    domainQuery = "",
    statuses = [],
    includeArchived = false,
    search = "",
    excludedCustomerIds = [],
  } = filters;

  if (audienceMode === "all") {
    const whereClauses = [
      "c.primary_email IS NOT NULL",
      "TRIM(c.primary_email) <> ''",
    ];
    const params = [];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      whereClauses.push("(c.display_name LIKE ? OR c.primary_email LIKE ?)");
      params.push(term, term);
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
        COUNT(DISTINCT s.sub_id) AS matching_subscriptions
      FROM customers c
      LEFT JOIN subscriptions s ON s.customer_id = c.customer_id
      LEFT JOIN subscription_items si ON si.sub_id = s.sub_id
      WHERE ${whereClauses.join(" AND ")}
      GROUP BY c.customer_id, c.display_name, c.primary_email, c.secondary_email
      ORDER BY c.display_name ASC
    `;
    const [rows] = await appDB.query(query, params);
    return rows;
  }

  const { whereSql, params } = buildAudienceWhere(filters);

  const query = `
    SELECT
      c.customer_id,
      c.display_name AS customer_name,
      c.primary_email,
      c.secondary_email,
      GROUP_CONCAT(DISTINCT NULLIF(TRIM(s.domain_name), '') ORDER BY s.domain_name SEPARATOR ', ') AS domains,
      GROUP_CONCAT(DISTINCT si.service_name ORDER BY si.service_name SEPARATOR ', ') AS services,
      COUNT(DISTINCT s.sub_id) AS matching_subscriptions
    FROM subscriptions s
    JOIN customers c ON s.customer_id = c.customer_id
    LEFT JOIN subscription_items si ON si.sub_id = s.sub_id
    WHERE ${whereSql}
    GROUP BY c.customer_id, c.display_name, c.primary_email, c.secondary_email
    ORDER BY c.display_name ASC
  `;

  const [rows] = await appDB.query(query, params);
  return rows;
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

export async function listCampaigns(limit = 50) {
  const [rows] = await appDB.query(
    `SELECT campaign_id, subject, template_key, filters_json, total_count, sent_count, failed_count, status, created_by, created_at, completed_at
     FROM bulk_campaigns
     ORDER BY created_at DESC
     LIMIT ?`,
    [Number(limit) || 50]
  );
  return rows;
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
