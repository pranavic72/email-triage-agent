"use client";
import { useState } from "react";

export type TriageEmail = {
  id: string;
  from_address: string;
  subject: string;
  date: string;
  category: string;
  urgency: string;
  summary: string;
  suggested_reply: string | null;
  status: string;
};

const URGENCY_STYLES: Record<string, string> = {
  high: "bg-red-50 text-red-700 border border-red-200",
  medium: "bg-amber-50 text-amber-700 border border-amber-200",
  low: "bg-gray-100 text-gray-600",
};

const CATEGORY_LABELS: Record<string, string> = {
  action_required: "Action required",
  fyi: "FYI",
  newsletter: "Newsletter",
  social: "Social",
  spam: "Spam",
};

export default function EmailCard({
  email,
  onUpdate,
}: {
  email: TriageEmail;
  onUpdate: () => void;
}) {
  const [reply, setReply] = useState(email.suggested_reply ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSend() {
    setLoading(true);
    await fetch("/api/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: email.id, reply_body: reply }),
    });
    setLoading(false);
    onUpdate();
  }

  async function handleDismiss() {
    await fetch("/api/emails", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: email.id, status: "dismissed" }),
    });
    onUpdate();
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm text-gray-900 truncate">
            {email.subject || "(no subject)"}
          </p>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{email.from_address}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${URGENCY_STYLES[email.urgency]}`}>
            {email.urgency}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
            {CATEGORY_LABELS[email.category] ?? email.category}
          </span>
        </div>
      </div>

      <p className="text-sm text-gray-700 leading-relaxed">{email.summary}</p>

      {email.suggested_reply && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-gray-500">Suggested reply</p>
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={4}
            className="w-full text-sm border border-gray-200 rounded-lg p-3 resize-y focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <div className="flex gap-2">
            <button
              onClick={handleSend}
              disabled={loading || !reply.trim()}
              className="text-sm px-4 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              {loading ? "Sending…" : "Approve & send"}
            </button>
            <button
              onClick={handleDismiss}
              className="text-sm px-4 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!email.suggested_reply && (
        <button
          onClick={handleDismiss}
          className="self-start text-sm px-4 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
