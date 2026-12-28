-- Create email_logs table to trace all outgoing emails (reminders, renewals, bulk, receipts, etc.)
CREATE TABLE IF NOT EXISTS email_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    subscription_id VARCHAR(50) NULL,
    customer_id VARCHAR(50) NULL,
    user_id BIGINT NULL,
    recipient_email TEXT NOT NULL,
    subject VARCHAR(500) NULL,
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

-- Backfill existing sent/failed/skipped notification_logs into email_logs if email_logs is empty
INSERT INTO email_logs (
    subscription_id,
    customer_id,
    user_id,
    recipient_email,
    subject,
    template_key,
    source,
    status,
    provider_id,
    error,
    sent_at,
    created_at
)
SELECT
    nl.subscription_id,
    s.customer_id,
    nl.user_id,
    COALESCE(NULLIF(c.primary_email, ''), 'N/A') AS recipient_email,
    et.subject,
    nl.template_key,
    CASE
        WHEN nl.template_key = 'renewal_confirmation' THEN 'renewal_confirmation'
        ELSE 'reminder'
    END AS source,
    nl.status,
    nl.provider_id,
    nl.error,
    nl.sent_at,
    nl.created_at
FROM notification_logs nl
LEFT JOIN subscriptions s ON nl.subscription_id = s.sub_id
LEFT JOIN customers c ON s.customer_id = c.customer_id
LEFT JOIN email_templates et ON nl.template_key = et.template_key
WHERE nl.status IN ('sent', 'failed', 'skipped')
  AND NOT EXISTS (SELECT 1 FROM email_logs LIMIT 1);
