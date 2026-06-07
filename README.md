# Email Triage Agent

An agentic AI app that reads your Gmail inbox, classifies emails by category and urgency, drafts replies, and surfaces them in a dashboard for human-in-the-loop approval. The agent never sends anything without your explicit approval.

---

## Context for a new chat

Paste this entire README at the start of a new conversation. It contains everything a new Claude instance needs: the full architecture, every file's purpose, the data flow, build order, and what's already implemented vs. what still needs work.

---

## Stack

| Layer | Tool | Cost |
|---|---|---|
| Email | Gmail API (OAuth 2.0) | Free |
| LLM | Anthropic API (`claude-haiku-4-5`) | Free tier |
| Storage | SQLite (`sql.js`) | Free — pure JS, no native build tools needed |
| Scheduler | `node-cron` (runs locally) | Free |
| UI | Next.js 14+ App Router + Tailwind CSS | Free |
| Hosting | Vercel free tier | Free |

---

## Project structure

Every file below exists and is fully implemented unless marked `[ ] TODO`.

```
email-triage-agent/
│
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Root layout, imports globals.css
│   ├── globals.css                   # Tailwind directives only
│   ├── dashboard/
│   │   └── page.tsx                  # Main triage UI — client component
│   └── api/
│       ├── triage/
│       │   └── route.ts              # POST — fetches + classifies unread emails
│       ├── emails/
│       │   └── route.ts              # GET (with filters) + PATCH (update status)
│       └── send/
│           └── route.ts              # POST — sends an approved reply via Gmail
│
├── components/
│   └── EmailCard.tsx                 # Single email card: summary, editable reply, approve/dismiss
│
├── lib/
│   ├── gmail/
│   │   ├── auth.ts                   # OAuth2 client — reads credentials.json + env tokens
│   │   └── fetch.ts                  # fetchUnreadEmails(), sendReply()
│   ├── claude/
│   │   └── classify.ts               # classifyEmail() — sends email to Haiku, returns JSON
│   └── db/
│       ├── index.ts                  # sql.js singleton — loads DB from disk, exposes saveDb()
│       └── schema.ts                 # CREATE TABLE + indexes — run once with npm run db:init
│
├── scheduler/
│   └── index.ts                      # node-cron job — hits POST /api/triage every 30 min
│
├── scripts/
│   └── oauth-init.ts                 # One-time OAuth flow — prints tokens to paste into .env.local
│
├── docs/
│   └── gmail-setup.md                # Step-by-step: Google Cloud project → credentials.json
│
├── .env.local.example                # Template — copy to .env.local and fill in
├── credentials.json.example          # Shape of the Google OAuth JSON file
├── .gitignore                        # Excludes .env.local, credentials.json, triage.db
├── package.json                      # All deps + scripts
├── tailwind.config.ts
├── tsconfig.json
└── next.config.ts
```

---

## Data flow

```
[node-cron scheduler]
        |
        | POST /api/triage
        v
[app/api/triage/route.ts]
        |
        | fetchUnreadEmails()    ← Gmail API (OAuth)
        | classifyEmail()        ← Anthropic API (claude-haiku-4-5)
        | INSERT OR IGNORE       ← SQLite (triage.db)
        v
[app/api/emails/route.ts]  ← GET /api/emails?urgency=high
        |
        v
[app/dashboard/page.tsx]   ← renders EmailCard per result
        |
        | user edits reply, clicks "Approve & send"
        v
[app/api/send/route.ts]    ← sendReply() via Gmail API
                           ← UPDATE status = 'sent' in SQLite
```

---

## Database schema

Single table: `triage_results`

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT PK | Gmail message ID |
| `thread_id` | TEXT | For threading replies |
| `from_address` | TEXT | Sender |
| `subject` | TEXT | |
| `date` | TEXT | Original email date |
| `body_preview` | TEXT | First 500 chars of body |
| `category` | TEXT | See categories below |
| `urgency` | TEXT | high / medium / low |
| `summary` | TEXT | One-sentence LLM summary |
| `suggested_reply` | TEXT | LLM draft, or NULL |
| `status` | TEXT | pending / approved / dismissed / sent |
| `created_at` | INTEGER | Unix timestamp |

---

## Email categories

| Value | Meaning |
|---|---|
| `action_required` | Needs a response or decision |
| `fyi` | Informational, no reply needed |
| `newsletter` | Bulk or marketing content |
| `social` | Social platform notifications |
| `spam` | Junk |

---

## Environment variables

```bash
# .env.local (never commit this file)

ANTHROPIC_API_KEY=sk-ant-...

# Filled automatically by scripts/oauth-init.ts after first OAuth flow
GMAIL_ACCESS_TOKEN=
GMAIL_REFRESH_TOKEN=
GMAIL_TOKEN_EXPIRY=

# How many unread emails to fetch per triage run (keep low during dev)
MAX_EMAILS_PER_RUN=20
```

---

## npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start Next.js dev server on localhost:3000 |
| `npm run db:init` | Create triage.db and run schema migrations |
| `npm run scheduler` | Start node-cron scheduler locally (every 30 min) |
| `npx tsx scripts/oauth-init.ts` | One-time OAuth flow to get Gmail tokens |

---

## Build order — implement in this sequence

This is the correct dependency order. Each step is independently testable before moving on.

### Step 1 — Gmail OAuth (`scripts/oauth-init.ts`) ← START HERE

```bash
npx tsx scripts/oauth-init.ts
```

The script will:
1. Print a Google auth URL to the terminal
2. Wait for you to paste back the code from the browser redirect
3. Exchange the code for tokens and print them

The redirect URL won't load in the browser — that's expected. Copy the `code=` value from it and paste it into the terminal prompt.

> The auth code expires in ~10 minutes. Complete the flow in one go. If you get an "invalid grant" error, run the script again.

Test: `.env.local` should now have all three values — `GMAIL_ACCESS_TOKEN`, `GMAIL_REFRESH_TOKEN`, `GMAIL_TOKEN_EXPIRY`.

### Step 2 — Database init
```bash
npm run db:init
```
Test: `ls triage.db` should exist. Open with any SQLite viewer and confirm the `triage_results` table exists.

### Step 3 — Fetch one email
Add a temporary test script or just curl after starting the dev server:
```bash
npm run dev
# in another terminal:
curl -X POST http://localhost:3000/api/triage
```
Test: response is `{ "processed": N }`. Check `triage.db` has rows.

### Step 4 — Verify classification
Query the database directly or hit the GET endpoint:
```bash
curl http://localhost:3000/api/emails
```
Test: rows have valid `category`, `urgency`, `summary` values. Tune the prompt in `lib/claude/classify.ts` if results are wrong.

### Step 5 — Dashboard UI
Open `http://localhost:3000/dashboard`. Email cards should render with urgency badges and suggested replies.
Test: click "Dismiss" on a card — it should disappear. The urgency filter tiles should update counts.

### Step 6 — Send a reply
Edit a suggested reply and click "Approve & send".
Test: check the recipient's inbox. Check the email's status in `triage.db` is now `sent`.

### Step 7 — Scheduler
```bash
npm run scheduler
```
Test: watch the terminal — triage should fire immediately on start, then every 30 minutes. New emails appear in the dashboard without manual intervention.

---

## What's implemented

All files are fully written:

- `scripts/oauth-init.ts` — one-time CLI OAuth flow: prints auth URL, accepts code, exchanges for tokens, prints values to paste into `.env.local`
- `lib/gmail/auth.ts` — OAuth2 client, reads credentials + env tokens
- `lib/gmail/fetch.ts` — fetches unread emails (capped at 2000 chars/email), extracts plain text body, sends replies
- `lib/claude/classify.ts` — system prompt, Haiku API call, JSON parsing with fallback
- `lib/db/index.ts` — `sql.js` singleton: loads `triage.db` from disk into memory, exposes `getDb()` and `saveDb()` — call `saveDb()` after every write
- `lib/db/schema.ts` — table + indexes, safe to re-run
- `app/api/triage/route.ts` — full agent loop: fetch → classify → INSERT OR IGNORE
- `app/api/emails/route.ts` — GET with urgency/category query params, sorted by urgency then date; PATCH for status updates
- `app/api/send/route.ts` — looks up email from DB, calls sendReply(), marks as sent
- `components/EmailCard.tsx` — editable textarea pre-filled with suggested reply, approve/dismiss buttons
- `app/dashboard/page.tsx` — urgency summary tiles, filtered email list, manual "Run triage" button
- `scheduler/index.ts` — fires immediately on start + every 30 min via node-cron

---

## Windows compatibility

`better-sqlite3` (the original choice) requires Visual Studio C++ build tools to compile on Windows and will fail without them. This project uses `sql.js` instead — a pure JavaScript SQLite port compiled to WebAssembly. It works on Windows, macOS, and Linux with no native build tools needed.

The key difference in usage: `sql.js` loads the entire database into memory on startup and requires an explicit `saveDb()` call after every write to persist changes back to disk. This is handled inside the API routes — you don't need to think about it.

---

## Deployment note

`node-cron` requires a persistent process — it does not work on Vercel serverless. Options:

- **Portfolio/local**: run `npm run scheduler` on your machine. Fine for a demo.
- **Vercel Cron** (free tier, up to 2 jobs): add to `vercel.json`:
  ```json
  {
    "crons": [{ "path": "/api/triage", "schedule": "*/30 * * * *" }]
  }
  ```
  This hits `POST /api/triage` on a schedule without needing a persistent process.

---

## Suggested prompt to continue in a new chat

> I'm building an Email Triage Agent. Here is the full README with architecture, file map, data flow, and build order: [paste this README]
>
> All files are fully implemented. I'm ready to start the build order. Help me with Step 1 — running `scripts/oauth-init.ts` to complete the Gmail OAuth flow and get my tokens into `.env.local`.
