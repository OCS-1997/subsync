import appDB from "./db/subsyncDB.js";

async function migrateEmailLogs() {
    console.log("Starting email_logs migration...");

    // 1. Create email_logs table
    await appDB.query(`
        CREATE TABLE IF NOT EXISTS email_logs (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            subscription_id VARCHAR(50) NULL,
            customer_id VARCHAR(50) NULL,
            user_id BIGINT NULL,
            recipient_email TEXT NOT NULL,
            subject VARCHAR(500) NULL,
            body_html MEDIUMTEXT NULL,
            template_key VARCHAR(100) NULL,
            source VARCHAR(64) NOT NULL DEFAULT 'system',
            status ENUM('sent', 'failed', 'blocked', 'queued', 'skipped') NOT NULL DEFAULT 'sent',
            provider_id VARCHAR(255) NULL,
            error TEXT NULL,
            sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_email_logs_subscription (subscription_id),
            INDEX idx_email_logs_customer (customer_id),
            INDEX idx_email_logs_template (template_key),
            INDEX idx_email_logs_source (source),
            INDEX idx_email_logs_status (status),
            INDEX idx_email_logs_sent_at (sent_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [colRows] = await appDB.query(`SHOW COLUMNS FROM email_logs LIKE 'body_html'`);
    if (colRows.length === 0) {
        await appDB.query(`ALTER TABLE email_logs ADD COLUMN body_html MEDIUMTEXT NULL AFTER subject`);
    }
    console.log("1/3: email_logs table ready.");

    // 2. Backfill from notification_logs (sent/failed/skipped)
    const [nlRes] = await appDB.query(`
        INSERT INTO email_logs (
            subscription_id, customer_id, user_id, recipient_email, subject,
            template_key, source, status, provider_id, error, sent_at, created_at
        )
        SELECT
            nl.subscription_id,
            s.customer_id,
            nl.user_id,
            COALESCE(NULLIF(c.primary_email, ''), 'N/A') AS recipient_email,
            et.subject,
            nl.template_key,
            CASE
                WHEN nl.template_key COLLATE utf8mb4_unicode_ci = 'renewal_confirmation' THEN 'renewal_confirmation'
                ELSE 'reminder'
            END AS source,
            nl.status,
            nl.provider_id,
            nl.error,
            nl.sent_at,
            nl.created_at
        FROM notification_logs nl
        LEFT JOIN subscriptions s
            ON nl.subscription_id COLLATE utf8mb4_unicode_ci = s.sub_id COLLATE utf8mb4_unicode_ci
        LEFT JOIN customers c
            ON s.customer_id COLLATE utf8mb4_unicode_ci = c.customer_id COLLATE utf8mb4_unicode_ci
        LEFT JOIN email_templates et
            ON nl.template_key COLLATE utf8mb4_unicode_ci = et.template_key COLLATE utf8mb4_unicode_ci
        WHERE nl.status IN ('sent', 'failed', 'skipped')
          AND NOT EXISTS (
              SELECT 1 FROM email_logs el
              WHERE el.subscription_id COLLATE utf8mb4_unicode_ci = nl.subscription_id COLLATE utf8mb4_unicode_ci
                AND el.template_key COLLATE utf8mb4_unicode_ci = nl.template_key COLLATE utf8mb4_unicode_ci
                AND el.sent_at = nl.sent_at
          );
    `);
    console.log(`2/3: Backfilled ${nlRes.affectedRows} rows from notification_logs.`);

    // 3a. Backfill manual reminders from activity_logs
    const [remRes] = await appDB.query(`
        INSERT INTO email_logs (
            subscription_id, customer_id, user_id, recipient_email, subject,
            template_key, source, status, provider_id, error, sent_at, created_at
        )
        SELECT
            al.resource_id AS subscription_id,
            s.customer_id,
            NULL AS user_id,
            COALESCE(NULLIF(c.primary_email, ''), 'N/A') AS recipient_email,
            et.subject,
            JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.templateKey')) AS template_key,
            'manual_reminder' AS source,
            'sent' AS status,
            JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.providerId')) AS provider_id,
            NULL AS error,
            al.timestamp AS sent_at,
            al.timestamp AS created_at
        FROM activity_logs al
        LEFT JOIN subscriptions s
            ON al.resource_id COLLATE utf8mb4_unicode_ci = s.sub_id COLLATE utf8mb4_unicode_ci
        LEFT JOIN customers c
            ON s.customer_id COLLATE utf8mb4_unicode_ci = c.customer_id COLLATE utf8mb4_unicode_ci
        LEFT JOIN email_templates et
            ON JSON_UNQUOTE(JSON_EXTRACT(al.details, '$.templateKey')) COLLATE utf8mb4_unicode_ci = et.template_key COLLATE utf8mb4_unicode_ci
        WHERE al.action = 'SEND_REMINDER'
          AND NOT EXISTS (
              SELECT 1 FROM email_logs el
              WHERE el.source = 'manual_reminder'
                AND el.subscription_id COLLATE utf8mb4_unicode_ci = al.resource_id COLLATE utf8mb4_unicode_ci
                AND el.sent_at = al.timestamp
          );
    `);

    // 3b. Backfill diagnostic test emails from activity_logs
    const [testRes] = await appDB.query(`
        INSERT INTO email_logs (
            subscription_id, customer_id, user_id, recipient_email, subject,
            template_key, source, status, provider_id, error, sent_at, created_at
        )
        SELECT
            NULL AS subscription_id,
            NULL AS customer_id,
            NULL AS user_id,
            al.resource_id AS recipient_email,
            '[Diagnostic] Subsync Mail Configuration Test' AS subject,
            'diagnostic_test' AS template_key,
            'system' AS source,
            'sent' AS status,
            NULL AS provider_id,
            NULL AS error,
            al.timestamp AS sent_at,
            al.timestamp AS created_at
        FROM activity_logs al
        WHERE al.action = 'TRIGGER_TEST_EMAIL'
          AND NOT EXISTS (
              SELECT 1 FROM email_logs el
              WHERE el.template_key COLLATE utf8mb4_unicode_ci = 'diagnostic_test'
                AND el.recipient_email COLLATE utf8mb4_unicode_ci = al.resource_id COLLATE utf8mb4_unicode_ci
                AND el.sent_at = al.timestamp
          );
    `);

    console.log(`3/3: Backfilled ${remRes.affectedRows} manual reminders and ${testRes.affectedRows} test emails from activity_logs.`);
    console.log("email_logs migration complete.");
    process.exit(0);
}

migrateEmailLogs().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
});
