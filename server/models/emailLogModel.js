import appDB from "../db/subsyncDB.js";

/**
 * Insert an email log entry
 * @param {Object} logData
 * @returns {Promise<number|null>}
 */
export async function createEmailLog({
    subscription_id = null,
    customer_id = null,
    user_id = null,
    recipient_email,
    subject = null,
    body_html = null,
    template_key = null,
    source = "system",
    status = "sent",
    provider_id = null,
    error = null,
    sent_at = new Date(),
}) {
    try {
        const sentAtDate = sent_at instanceof Date ? sent_at : new Date(sent_at);
        const recipientStr = Array.isArray(recipient_email)
            ? recipient_email.filter(Boolean).join(", ")
            : String(recipient_email || "N/A");

        const [result] = await appDB.query(
            `
            INSERT INTO email_logs (
                subscription_id, customer_id, user_id, recipient_email,
                subject, body_html, template_key, source, status, provider_id, error, sent_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                subscription_id || null,
                customer_id || null,
                user_id || null,
                recipientStr,
                subject ? String(subject).slice(0, 500) : null,
                body_html || null,
                template_key ? String(template_key).slice(0, 100) : null,
                source ? String(source).slice(0, 64) : "system",
                status || "sent",
                provider_id ? String(provider_id).slice(0, 255) : null,
                error || null,
                sentAtDate,
            ]
        );

        return result.insertId || null;
    } catch (err) {
        // Never break email delivery if logging fails
        console.error("[createEmailLog] Failed to record email log:", err.message);
        return null;
    }
}

/**
 * Get email logs with filters and pagination
 * @param {Object} filters
 * @returns {Promise<{logs: Array, total: number, page: number, limit: number, totalPages: number}>}
 */
export async function getEmailLogs({
    search = null,
    subscription_id = null,
    customer_id = null,
    recipient_email = null,
    template_key = null,
    source = null,
    domain_name = null,
    start_date = null,
    end_date = null,
    status = null,
    page = 1,
    limit = 25,
} = {}) {
    try {
        const safePage = Math.max(1, parseInt(page, 10) || 1);
        const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

        const whereClauses = [];
        const params = [];

        if (search && String(search).trim() !== "") {
            const q = `%${String(search).trim()}%`;
            whereClauses.push(
                `(el.recipient_email LIKE ? OR el.subject LIKE ? OR el.subscription_id LIKE ? OR s.domain_name LIKE ? OR c.display_name LIKE ? OR c.company_name LIKE ? OR el.provider_id LIKE ?)`
            );
            params.push(q, q, q, q, q, q, q);
        }
        if (subscription_id) {
            whereClauses.push(`el.subscription_id LIKE ?`);
            params.push(`%${subscription_id}%`);
        }
        if (customer_id) {
            whereClauses.push(`el.customer_id = ?`);
            params.push(customer_id);
        }
        if (recipient_email) {
            whereClauses.push(`el.recipient_email LIKE ?`);
            params.push(`%${recipient_email}%`);
        }
        if (template_key) {
            whereClauses.push(`el.template_key = ?`);
            params.push(template_key);
        }
        if (source) {
            whereClauses.push(`el.source = ?`);
            params.push(source);
        }
        if (domain_name) {
            whereClauses.push(`s.domain_name LIKE ?`);
            params.push(`%${domain_name}%`);
        }
        if (start_date) {
            whereClauses.push(`DATE(el.sent_at) >= DATE(?)`);
            params.push(start_date);
        }
        if (end_date) {
            whereClauses.push(`DATE(el.sent_at) <= DATE(?)`);
            params.push(end_date);
        }
        if (status) {
            whereClauses.push(`el.status = ?`);
            params.push(status);
        }

        const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

        const [countResult] = await appDB.query(
            `
            SELECT
                COUNT(*) as total,
                COALESCE(SUM(CASE WHEN el.status = 'sent' THEN 1 ELSE 0 END), 0) as sent_count,
                COALESCE(SUM(CASE WHEN el.status = 'failed' THEN 1 ELSE 0 END), 0) as failed_count,
                COALESCE(SUM(CASE WHEN el.status = 'blocked' THEN 1 ELSE 0 END), 0) as blocked_count,
                COALESCE(SUM(CASE WHEN el.status = 'queued' THEN 1 ELSE 0 END), 0) as queued_count,
                COALESCE(SUM(CASE WHEN el.status = 'skipped' THEN 1 ELSE 0 END), 0) as skipped_count
            FROM email_logs el
            LEFT JOIN subscriptions s ON el.subscription_id = s.sub_id
            LEFT JOIN customers c ON COALESCE(el.customer_id, s.customer_id) = c.customer_id
            ${whereStr}
            `,
            params
        );

        const total = Number(countResult[0]?.total || 0);
        const stats = {
            total,
            sent: Number(countResult[0]?.sent_count || 0),
            failed: Number(countResult[0]?.failed_count || 0),
            blocked: Number(countResult[0]?.blocked_count || 0),
            queued: Number(countResult[0]?.queued_count || 0),
            skipped: Number(countResult[0]?.skipped_count || 0),
        };
        const offset = (safePage - 1) * safeLimit;

        const [logs] = await appDB.query(
            `
            SELECT
                el.id,
                el.subscription_id,
                COALESCE(el.customer_id, s.customer_id) AS customer_id,
                el.user_id,
                el.recipient_email,
                el.subject,
                (el.body_html IS NOT NULL AND el.body_html != '') AS has_body,
                el.template_key,
                el.source,
                el.status,
                el.provider_id,
                el.error,
                el.sent_at,
                el.created_at,
                s.domain_name,
                COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), CONCAT_WS(' ', c.first_name, c.last_name)) AS customer_name,
                c.primary_email AS customer_email
            FROM email_logs el
            LEFT JOIN subscriptions s ON el.subscription_id = s.sub_id
            LEFT JOIN customers c ON COALESCE(el.customer_id, s.customer_id) = c.customer_id
            ${whereStr}
            ORDER BY el.sent_at DESC, el.id DESC
            LIMIT ? OFFSET ?
            `,
            [...params, safeLimit, offset]
        );

        return {
            logs,
            total,
            stats,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit)),
        };
    } catch (error) {
        console.error("Error fetching email logs:", error);
        throw error;
    }
}

/**
 * Get email log by ID
 * @param {number} logId
 * @returns {Promise<Object|null>}
 */
export async function getEmailLogById(logId) {
    try {
        const [logs] = await appDB.query(
            `
            SELECT
                el.*,
                COALESCE(el.customer_id, s.customer_id) AS resolved_customer_id,
                s.domain_name,
                COALESCE(NULLIF(c.display_name, ''), NULLIF(c.company_name, ''), CONCAT_WS(' ', c.first_name, c.last_name)) AS customer_name,
                c.primary_email AS customer_email
            FROM email_logs el
            LEFT JOIN subscriptions s ON el.subscription_id = s.sub_id
            LEFT JOIN customers c ON COALESCE(el.customer_id, s.customer_id) = c.customer_id
            WHERE el.id = ?
            `,
            [logId]
        );

        return logs.length > 0 ? logs[0] : null;
    } catch (error) {
        console.error("Error fetching email log:", error);
        throw error;
    }
}
