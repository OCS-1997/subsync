import appDB from '../db/subsyncDB.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  try {
    const sqlPath = path.join(__dirname, '../migrations/20261203_payments_permissions.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const stmts = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    for (const stmt of stmts) {
      await appDB.query(stmt);
    }
    console.log('✅ Payments RBAC permissions migration applied successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

run();
