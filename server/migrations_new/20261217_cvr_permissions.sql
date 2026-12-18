START TRANSACTION;

INSERT INTO permissions (permission_key, resource, action, description)
SELECT 'cvr.view', 'cvr', 'view', 'View own, team, and participating customer visits'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.view')
UNION ALL
SELECT 'cvr.view_all', 'cvr', 'view_all', 'View all customer visits across the organization'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.view_all')
UNION ALL
SELECT 'cvr.create', 'cvr', 'create', 'Schedule new customer visits and meetings'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.create')
UNION ALL
SELECT 'cvr.update', 'cvr', 'update', 'Edit customer visit details and preparation'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.update')
UNION ALL
SELECT 'cvr.delete', 'cvr', 'delete', 'Delete customer visits'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.delete')
UNION ALL
SELECT 'cvr.document', 'cvr', 'document', 'Document meeting summaries, decisions, outcomes, and findings'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.document')
UNION ALL
SELECT 'cvr.assign_actions', 'cvr', 'assign_actions', 'Create and assign follow-up actions from visits'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.assign_actions')
UNION ALL
SELECT 'cvr.update_actions', 'cvr', 'update_actions', 'Update progress and status of assigned follow-up actions'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.update_actions')
UNION ALL
SELECT 'cvr.manage_all', 'cvr', 'manage_all', 'Full administrative control over all CVR records and reports'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE permission_key = 'cvr.manage_all');

SET @admin_role_id = (SELECT id FROM roles WHERE role_key = 'admin');
SET @manager_role_id = (SELECT id FROM roles WHERE role_key = 'manager');

-- Admin gets all CVR permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT @admin_role_id, p.id
FROM permissions p
WHERE p.permission_key LIKE 'cvr.%'
  AND @admin_role_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp WHERE rp.role_id = @admin_role_id AND rp.permission_id = p.id
  );

-- Manager gets view, view_all, create, update, document, assign_actions, update_actions
INSERT INTO role_permissions (role_id, permission_id)
SELECT @manager_role_id, p.id
FROM permissions p
WHERE p.permission_key IN (
    'cvr.view', 'cvr.view_all', 'cvr.create', 'cvr.update',
    'cvr.document', 'cvr.assign_actions', 'cvr.update_actions'
  )
  AND @manager_role_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp WHERE rp.role_id = @manager_role_id AND rp.permission_id = p.id
  );

-- Sales & Support get view, create, update, document, assign_actions, update_actions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.role_key IN ('sales', 'support')
  AND p.permission_key IN (
    'cvr.view', 'cvr.create', 'cvr.update',
    'cvr.document', 'cvr.assign_actions', 'cvr.update_actions'
  )
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id
  );

-- Other roles (viewer, intern) get view and update_actions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.role_key NOT IN ('admin', 'manager', 'sales', 'support')
  AND p.permission_key IN ('cvr.view', 'cvr.update_actions')
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id
  );

COMMIT;
