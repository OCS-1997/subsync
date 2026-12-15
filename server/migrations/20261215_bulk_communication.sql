-- Migration: Create Bulk Communication tables, RBAC permissions, and assign to Admin role
-- Date: 2026-12-15

CREATE TABLE IF NOT EXISTS bulk_campaigns (
  campaign_id VARCHAR(64) PRIMARY KEY,
  subject VARCHAR(500) NOT NULL,
  body_html LONGTEXT NOT NULL,
  template_key VARCHAR(120) NULL,
  filters_json JSON NULL,
  total_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  status ENUM('queued', 'sending', 'completed', 'failed') NOT NULL DEFAULT 'queued',
  created_by VARCHAR(120) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS bulk_campaign_recipients (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  campaign_id VARCHAR(64) NOT NULL,
  customer_id VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  status ENUM('sent', 'failed') NOT NULL,
  error_message TEXT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_campaign_id (campaign_id)
);

INSERT IGNORE INTO permissions (permission_key, resource, action, description) VALUES
('bulk_communication.view', 'bulk_communication', 'view', 'View bulk communication & campaign history'),
('bulk_communication.send', 'bulk_communication', 'send', 'Send bulk email campaigns');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.permission_key IN ('bulk_communication.view', 'bulk_communication.send')
WHERE r.role_key = 'admin';
