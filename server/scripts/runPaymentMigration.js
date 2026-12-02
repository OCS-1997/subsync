import appDB from '../db/subsyncDB.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  try {
    const sqlPath = path.join(__dirname, '../migrations/20261127_create_payments_and_cycles.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const stmts = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
    for (const stmt of stmts) {
      await appDB.query(stmt);
    }
    
    // Add columns to subscriptions safely
    const [cols] = await appDB.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'subscriptions'
    `);
    const colNames = cols.map(c => c.COLUMN_NAME);
    if (!colNames.includes('payment_mode')) {
      await appDB.query("ALTER TABLE subscriptions ADD COLUMN payment_mode ENUM('manual', 'payment_link', 'razorpay_auto') NOT NULL DEFAULT 'payment_link'");
      console.log("Added payment_mode to subscriptions");
    }
    if (!colNames.includes('payment_status')) {
      await appDB.query("ALTER TABLE subscriptions ADD COLUMN payment_status ENUM('paid', 'unpaid', 'partially_paid', 'grace_period', 'overdue') NOT NULL DEFAULT 'unpaid'");
      console.log("Added payment_status to subscriptions");
    }

    console.log("✅ Payments and Billing Cycles tables migrated successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  }
}

run();
