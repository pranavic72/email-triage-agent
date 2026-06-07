"use client";
import { useEffect, useState, useCallback } from "react";
import EmailCard, { type TriageEmail } from "@/components/EmailCard";

export default function DashboardPage() {
  const [emails, setEmails] = useState<TriageEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [triaging, setTriaging] = useState(false);
  const [filter, setFilter] = useState<"all" | "high" | "medium" | "low">("all");

  const fetchEmails = useCallback(async () => {
    setLoading(true);
    const params = filter !== "all" ? `?urgency=${filter}` : "";
    const res = await fetch(`/api/emails${params}`);
    const data = await res.json();
    setEmails(data);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  async function runTriage() {
    setTriaging(true);
    await fetch("/api/triage", { method: "POST" });
    await fetchEmails();
    setTriaging(false);
  }

  const counts = {
    high: emails.filter((e) => e.urgency === "high").length,
    medium: emails.filter((e) => e.urgency === "medium").length,
    low: emails.filter((e) => e.urgency === "low").length,
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Inbox triage</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {emails.length} pending email{emails.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={runTriage}
            disabled={triaging}
            className="text-sm px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 disabled:opacity-40 transition-colors"
          >
            {triaging ? "Triaging…" : "Run triage"}
          </button>
        </div>

        {/* Urgency summary */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {(["high", "medium", "low"] as const).map((u) => (
            <button
              key={u}
              onClick={() => setFilter(filter === u ? "all" : u)}
              className={`text-left p-3 rounded-xl border transition-colors ${
                filter === u
                  ? "border-gray-900 bg-white"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <p className="text-xs text-gray-500 capitalize">{u} urgency</p>
              <p className="text-2xl font-medium text-gray-900 mt-0.5">{counts[u]}</p>
            </button>
          ))}
        </div>

        {/* Email list */}
        {loading ? (
          <p className="text-sm text-gray-400 text-center py-16">Loading…</p>
        ) : emails.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-16">
            No pending emails. Run triage to fetch new ones.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {emails.map((email) => (
              <EmailCard key={email.id} email={email} onUpdate={fetchEmails} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
