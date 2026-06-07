import Anthropic from "@anthropic-ai/sdk";
import type { RawEmail } from "../gmail/fetch";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export type Category =
  | "action_required"
  | "fyi"
  | "newsletter"
  | "social"
  | "spam";
export type Urgency = "high" | "medium" | "low";

export interface ClassificationResult {
  category: Category;
  urgency: Urgency;
  summary: string;
  suggested_reply: string | null;
}

const SYSTEM_PROMPT = `You are an email triage assistant. Classify emails and draft replies where helpful.

Categories:
- action_required: needs a response or decision
- fyi: informational, no reply needed
- newsletter: bulk or marketing content
- social: notifications from social platforms
- spam: junk

Urgency:
- high: reply within hours
- medium: reply within a day
- low: no rush

Respond ONLY with valid JSON. No preamble, no markdown, no explanation.
Schema: { "category": string, "urgency": string, "summary": string, "suggested_reply": string | null }`;

export async function classifyEmail(
  email: RawEmail
): Promise<ClassificationResult> {
  const userMessage = `From: ${email.from}
Subject: ${email.subject}
Date: ${email.date}

${email.body}`;

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 512,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  try {
    return JSON.parse(text) as ClassificationResult;
  } catch {
    // Fallback if JSON parse fails
    return {
      category: "fyi",
      urgency: "low",
      summary: "Could not classify this email.",
      suggested_reply: null,
    };
  }
}
