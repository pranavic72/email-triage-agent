import { NextResponse } from "next/server";
import { fetchUnreadEmails } from "@/lib/gmail/fetch";
import { classifyEmail } from "@/lib/claude/classify";
import { getDb, saveDb } from "@/lib/db";

export async function POST() {
  try {
    const maxEmails = Number(process.env.MAX_EMAILS_PER_RUN ?? 20);
    const emails = await fetchUnreadEmails(maxEmails);

    if (emails.length === 0) {
      return NextResponse.json({ message: "No unread emails found.", processed: 0 });
    }

    const db = await getDb();
    let processed = 0;

    for (const email of emails) {
      // Skip already-stored emails
      const existing = db.exec(
        `SELECT id FROM triage_results WHERE id = '${email.id}' LIMIT 1`
      );
      if (existing.length > 0 && existing[0].values.length > 0) continue;

      const result = await classifyEmail(email);

      db.run(
        `INSERT INTO triage_results
          (id, thread_id, from_address, subject, date, body_preview,
           category, urgency, summary, suggested_reply, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [
          email.id,
          email.threadId,
          email.from,
          email.subject,
          email.date,
          email.body.slice(0, 500),
          result.category,
          result.urgency,
          result.summary,
          result.suggested_reply ?? null,
        ]
      );
      processed++;
    }

    saveDb(db);
    return NextResponse.json({ message: "Triage complete.", processed });
  } catch (err: any) {
    console.error("[triage]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
