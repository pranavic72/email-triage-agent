import { NextRequest, NextResponse } from "next/server";
import { sendReply } from "@/lib/gmail/fetch";
import { getDb, saveDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { id, reply_body } = await req.json();

  if (!id || !reply_body) {
    return NextResponse.json(
      { error: "id and reply_body required" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const result = db.exec(
    `SELECT * FROM triage_results WHERE id = '${id}' LIMIT 1`
  );

  if (!result.length || !result[0].values.length) {
    return NextResponse.json({ error: "Email not found" }, { status: 404 });
  }

  const { columns, values } = result[0];
  const email = Object.fromEntries(columns.map((col, i) => [col, values[0][i]])) as any;

  try {
    await sendReply(
      email.thread_id,
      email.from_address,
      email.subject,
      reply_body
    );

    db.run(`UPDATE triage_results SET status = 'sent' WHERE id = ?`, [id]);
    saveDb(db);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("[send]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
