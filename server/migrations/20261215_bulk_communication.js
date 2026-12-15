import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import appDB from "../db/subsyncDB.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const sqlPath = path.join(__dirname, "20261215_bulk_communication.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");

  // Split into individual statements and execute sequentially
  const statements = sql
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  for (const stmt of statements) {
    await appDB.query(stmt);
  }

  console.log("✅ 20261215_bulk_communication migration applied successfully.");
}

runMigration()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  });
