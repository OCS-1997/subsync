-- Backfill historical manually-triggered emails from activity_logs into email_logs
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
