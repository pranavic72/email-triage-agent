import { google } from "googleapis";
import { getOAuthClient } from "./auth";

export interface RawEmail {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  body: string;
  date: string;
}

export async function fetchUnreadEmails(
  maxResults = 20
): Promise<RawEmail[]> {
  const auth = getOAuthClient();
  const gmail = google.gmail({ version: "v1", auth });

  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: "is:unread",
    maxResults,
  });

  const messages = listRes.data.messages ?? [];
  if (messages.length === 0) return [];

  const emails = await Promise.all(
    messages.map(async (msg) => {
      const detail = await gmail.users.messages.get({
        userId: "me",
        id: msg.id!,
        format: "full",
      });

      const headers = detail.data.payload?.headers ?? [];
      const get = (name: string) =>
        headers.find((h) => h.name?.toLowerCase() === name)?.value ?? "";

      const body = extractBody(detail.data.payload);

      return {
        id: msg.id!,
        threadId: msg.threadId!,
        from: get("from"),
        subject: get("subject"),
        body: body.slice(0, 2000), // cap to save tokens
        date: get("date"),
      };
    })
  );

  return emails;
}

export async function sendReply(
  threadId: string,
  to: string,
  subject: string,
  body: string
) {
  const auth = getOAuthClient();
  const gmail = google.gmail({ version: "v1", auth });

  const raw = makeRaw(to, subject, body);

  await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw, threadId },
  });
}

function extractBody(payload: any): string {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return Buffer.from(payload.body.data, "base64").toString("utf-8");
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      const result = extractBody(part);
      if (result) return result;
    }
  }
  return "";
}

function makeRaw(to: string, subject: string, body: string): string {
  const message = [
    `To: ${to}`,
    `Subject: Re: ${subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
  ].join("\n");
  return Buffer.from(message).toString("base64url");
}
