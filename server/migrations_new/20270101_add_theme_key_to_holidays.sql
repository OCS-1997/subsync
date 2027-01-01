-- Migration: Add theme_key to holidays table for linking Login themes to Leaves & Permissions holidays
SET @dbname = DATABASE();
SET @tablename = 'holidays';
SET @columnname = 'theme_key';

SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = @columnname
  ) > 0,
  'SELECT 1',
  'ALTER TABLE holidays ADD COLUMN theme_key VARCHAR(64) NULL DEFAULT NULL AFTER is_recurring'
));

PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Auto-link standard seeded holidays if not already linked
UPDATE holidays SET theme_key = 'new-year' WHERE theme_key IS NULL AND name LIKE '%New Year%';
UPDATE holidays SET theme_key = 'republic-day' WHERE theme_key IS NULL AND name LIKE '%Republic%';
UPDATE holidays SET theme_key = 'independence-day' WHERE theme_key IS NULL AND name LIKE '%Independence%';
UPDATE holidays SET theme_key = 'gandhi-jayanti' WHERE theme_key IS NULL AND name LIKE '%Gandhi%';
UPDATE holidays SET theme_key = 'christmas' WHERE theme_key IS NULL AND name LIKE '%Christmas%';
