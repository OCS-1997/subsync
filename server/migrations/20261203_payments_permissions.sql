-- Migration: Add RBAC permissions for Payments & Billing Cycles module (Admin-only)
-- Date: 2026-12-03

START TRANSACTION;

INSERT IGNORE INTO permissions (permission_key, resource, action, description) VALUES
('payments.view', 'payments', 'view', 'View payments ledger and subscription billing cycles'),
('payments.manage', 'payments', 'manage', 'Record offline payments and manage payment links');

-- Assign to Admin role only
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.permission_key IN ('payments.view', 'payments.manage')
WHERE r.role_key = 'admin';

COMMIT;
