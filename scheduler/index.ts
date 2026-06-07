import cron from "node-cron";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function runTriage() {
  console.log(`[scheduler] Running triage at ${new Date().toISOString()}`);
  try {
    const res = await fetch(`${BASE_URL}/api/triage`, { method: "POST" });
    const data = await res.json();
    console.log(`[scheduler] Done:`, data);
  } catch (err) {
    console.error(`[scheduler] Error:`, err);
  }
}

// Run every 30 minutes
cron.schedule("*/30 * * * *", runTriage);

// Also run immediately on start
runTriage();

console.log("[scheduler] Running. Triage fires every 30 minutes.");
console.log("[scheduler] Press Ctrl+C to stop.");
