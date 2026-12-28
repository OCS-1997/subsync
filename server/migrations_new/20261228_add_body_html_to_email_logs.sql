-- Add body_html column to email_logs so sent emails can be previewed and resent
SET @col_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'email_logs'
      AND COLUMN_NAME = 'body_html'
);

SET @sql = IF(
    @col_exists = 0,
    'ALTER TABLE email_logs ADD COLUMN body_html MEDIUMTEXT NULL AFTER subject',
    'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
