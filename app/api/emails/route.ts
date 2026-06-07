import { NextRequest, NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? "pending";
  const urgency = searchParams.get("urgency");
  const category = searchParams.get("category");

  const db = await getDb();

  let query = `SELECT * FROM triage_results WHERE status = '${status}'`;
  if (urgency) query += ` AND urgency = '${urgency}'`;
  if (category) query += ` AND category = '${category}'`;
  query += ` ORDER BY
    CASE urgency WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
    created_at DESC`;

  const result = db.exec(query);

  if (!result.length) return NextResponse.json([]);

  const { columns, values } = result[0];
  const rows = values.map((row) =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );

  return NextResponse.json(rows);
}

export async function PATCH(req: NextRequest) {
  const { id, status } = await req.json();
  if (!id || !status) {
    return NextResponse.json({ error: "id and status required" }, { status: 400 });
  }

  const allowed = ["pending", "approved", "dismissed", "sent"];
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }

  const db = await getDb();
  db.run(`UPDATE triage_results SET status = ? WHERE id = ?`, [status, id]);
  saveDb(db);

  return NextResponse.json({ ok: true });
}
