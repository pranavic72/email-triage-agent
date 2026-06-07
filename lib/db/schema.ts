import { getDb, saveDb } from "./index";

export async function initSchema() {
  const db = await getDb();

  db.run(`
    CREATE TABLE IF NOT EXISTS triage_results (
      id            TEXT PRIMARY KEY,
      thread_id     TEXT NOT NULL,
      from_address  TEXT NOT NULL,
      subject       TEXT NOT NULL,
      date          TEXT NOT NULL,
      body_preview  TEXT NOT NULL,
      category      TEXT NOT NULL,
      urgency       TEXT NOT NULL,
      summary       TEXT NOT NULL,
      suggested_reply TEXT,
      status        TEXT NOT NULL DEFAULT 'pending',
      created_at    INTEGER NOT NULL DEFAULT (strftime('%s','now'))
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_status   ON triage_results(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_urgency  ON triage_results(urgency)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_category ON triage_results(category)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_created  ON triage_results(created_at)`);

  saveDb(db);
  console.log("Database initialised at triage.db");
}

initSchema().catch(console.error);
