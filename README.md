# 📬 Email Triage Agent

> Your inbox, sorted by an AI, with you in charge. ✨

An AI agent that reads your Gmail inbox, figures out what each email is and how urgent it is, drafts replies, and lines everything up in a dashboard for you to review. **Nothing is ever sent without your explicit approval.** 🔒

---

## ✨ Features

- 🤖 **Automatic triage**: fetches unread Gmail messages and classifies them with Claude (`claude-haiku-4-5`)
- 🏷️ **Category + urgency labels**: `action_required`, `fyi`, `newsletter`, `social`, `spam`, each rated high / medium / low
- 📝 **One-line summaries** so you can skim your inbox in seconds
- ✍️ **Suggested replies**: editable drafts for emails that need a response
- ✅ **Human-in-the-loop**: approve & send, or dismiss, right from the dashboard
- ⏰ **Scheduled runs**: a background job triages your inbox every 30 minutes
- 🪟 **Works everywhere**: uses `sql.js` (SQLite in WebAssembly), so no native build tools on Windows, macOS, or Linux

---

## 🧰 Tech Stack

| Layer        | Tool                                  |
| ------------ | ------------------------------------- |
| 📧 Email     | Gmail API (OAuth 2.0)                 |
| 🧠 LLM       | Anthropic API (`claude-haiku-4-5`)    |
| 🗄️ Storage   | SQLite via `sql.js`                   |
| ⏱️ Scheduler | `node-cron`                           |
| 🎨 UI        | Next.js (App Router) + Tailwind CSS   |
| ☁️ Hosting   | Local, or Vercel (see [Deployment](#-deployment)) |

---

## 🔄 How It Works

```
[Scheduler or "Run triage" button]
              |
              | POST /api/triage
              v
   fetchUnreadEmails()   <- Gmail API
   classifyEmail()       <- Anthropic API
   INSERT OR IGNORE      -> triage.db (SQLite)
              |
              v
   GET /api/emails       -> Dashboard (one EmailCard per email)
              |
              | edit reply, click "Approve & send"
              v
   POST /api/send        -> Gmail sends the reply, status set to 'sent'
```

---

## 🚀 Getting Started

### 📋 Prerequisites

- Node.js 18+
- A Google account + a Google Cloud project with the Gmail API enabled
- An Anthropic API key

### 1️⃣ Install

```bash
git clone https://github.com/pranavic72/email-triage-agent.git
cd email-triage-agent
npm install
```

### 2️⃣ Create Google OAuth credentials

Follow [`docs/gmail-setup.md`](docs/gmail-setup.md) to set up your Google Cloud project, then save the downloaded OAuth file as `credentials.json` in the project root (see `credentials.json.example` for the shape).

### 3️⃣ Configure environment variables

```bash
cp .env.local.example .env.local
```

Then edit `.env.local`:

```bash
ANTHROPIC_API_KEY=sk-ant-...

# Filled in by the OAuth script in the next step
GMAIL_ACCESS_TOKEN=
GMAIL_REFRESH_TOKEN=
GMAIL_TOKEN_EXPIRY=

# Unread emails to process per run (keep low while testing)
MAX_EMAILS_PER_RUN=20
```

### 4️⃣ Authorize Gmail

```bash
npx tsx scripts/oauth-init.ts
```

1. 🔗 The script prints a Google authorization URL. Open it and approve access.
2. 🚧 The browser redirects to a page that won't load. That's expected!
3. 📋 Copy the `code=` value from the redirect URL and paste it into the terminal.
4. 🔑 The script prints your tokens. Paste them into `.env.local`.

> ⚠️ The code expires after ~10 minutes. If you see an `invalid grant` error, just run the script again.

### 5️⃣ Initialize the database

```bash
npm run db:init
```

Creates `triage.db` with the `triage_results` table. Safe to re-run.

### 6️⃣ Run it

```bash
npm run dev
```

Open [http://localhost:3000/dashboard](http://localhost:3000/dashboard) and click **Run triage** 🎉

Want it to run on autopilot? Start the scheduler in a second terminal:

```bash
npm run scheduler
```

It triages once right away, then every 30 minutes.

---

## 🖱️ Usage

1. ▶️ **Run triage** to fetch and classify unread emails. Results show up as cards.
2. 🎚️ **Filter** by urgency with the summary tiles at the top.
3. 👀 **Review** each card: category, urgency, summary, and suggested reply.
4. ✏️ **Edit** the reply if you like, then hit **Approve & send**, or **Dismiss** to hide the email.

---

## 📜 Scripts

| Command                         | What it does                                     |
| ------------------------------- | ------------------------------------------------ |
| `npm run dev`                   | Start the Next.js dev server on `localhost:3000` |
| `npm run db:init`               | Create `triage.db` and apply the schema          |
| `npm run scheduler`             | Run triage on startup and every 30 minutes       |
| `npx tsx scripts/oauth-init.ts` | One-time Gmail OAuth flow                        |

---

## 🗂️ Project Structure

```
email-triage-agent/
├── app/
│   ├── dashboard/page.tsx      # Triage dashboard (client component)
│   └── api/
│       ├── triage/route.ts     # POST: fetch + classify unread emails
│       ├── emails/route.ts     # GET (filterable) + PATCH (update status)
│       └── send/route.ts       # POST: send an approved reply via Gmail
├── components/
│   └── EmailCard.tsx           # Email card with editable reply + actions
├── lib/
│   ├── gmail/
│   │   ├── auth.ts             # OAuth2 client
│   │   └── fetch.ts            # fetchUnreadEmails(), sendReply()
│   ├── claude/
│   │   └── classify.ts         # classifyEmail(): prompt + JSON parsing
│   └── db/
│       ├── index.ts            # sql.js singleton: getDb(), saveDb()
│       └── schema.ts           # Table and index definitions
├── scheduler/index.ts          # node-cron job that calls /api/triage
├── scripts/oauth-init.ts       # One-time OAuth helper
└── docs/gmail-setup.md         # Google Cloud setup guide
```

---

## 🔌 API

| Endpoint      | Method | Description                                                                  |
| ------------- | ------ | ---------------------------------------------------------------------------- |
| `/api/triage` | POST   | Fetch, classify, and store unread emails. Returns `{ "processed": N }`       |
| `/api/emails` | GET    | List results. Optional params: `urgency`, `category`. Sorted by urgency, then date |
| `/api/emails` | PATCH  | Update an email's status (e.g. dismiss)                                      |
| `/api/send`   | POST   | Send the approved reply via Gmail and mark the email as `sent`               |

---

## 🗃️ Data Model

Everything lives in one table: `triage_results`.

| Column            | Type    | Notes                                      |
| ----------------- | ------- | ------------------------------------------ |
| `id`              | TEXT PK | Gmail message ID                           |
| `thread_id`       | TEXT    | Used to thread replies                     |
| `from_address`    | TEXT    | Sender                                     |
| `subject`         | TEXT    |                                            |
| `date`            | TEXT    | Original email date                        |
| `body_preview`    | TEXT    | First 500 characters of the body           |
| `category`        | TEXT    | See below                                  |
| `urgency`         | TEXT    | `high`, `medium`, or `low`                 |
| `summary`         | TEXT    | One-sentence summary                       |
| `suggested_reply` | TEXT    | Drafted reply, or `NULL`                   |
| `status`          | TEXT    | `pending`, `approved`, `dismissed`, `sent` |
| `created_at`      | INTEGER | Unix timestamp                             |

### 🏷️ Categories

| Value             | Meaning                         |
| ----------------- | ------------------------------- |
| `action_required` | 🔥 Needs a response or decision |
| `fyi`             | ℹ️ Informational, no reply needed |
| `newsletter`      | 📰 Bulk or marketing content    |
| `social`          | 💬 Social platform notifications |
| `spam`            | 🗑️ Junk                         |

---

## ☁️ Deployment

`node-cron` needs a long-running process, so the scheduler doesn't work on Vercel's serverless platform. Two options:

- 💻 **Run locally**: keep `npm run scheduler` running on your machine. Great for personal use or a demo.
- ▲ **Vercel Cron**: add a `vercel.json` so Vercel calls the triage endpoint on a schedule:

  ```json
  {
    "crons": [{ "path": "/api/triage", "schedule": "*/30 * * * *" }]
  }
  ```

  ⚠️ Vercel Cron sends `GET` requests, but `/api/triage` is a `POST` route. You'll need to accept `GET` there too (ideally with a secret check).

> 🗄️ `triage.db` is a local file and won't persist on Vercel's ephemeral filesystem, so a hosted setup needs a different storage layer.

---

## 🔐 Security

- 🙈 `.env.local`, `credentials.json`, and `triage.db` are git-ignored. Never commit them.
- 🛑 The agent only sends email when you click **Approve & send**.
- 📤 Email content is sent to the Anthropic API for classification (first 2,000 characters per email).

---

## 🛠️ Troubleshooting

| Problem                      | Fix                                                                      |
| ---------------------------- | ------------------------------------------------------------------------ |
| `invalid grant` during OAuth | Code expired. Re-run `npx tsx scripts/oauth-init.ts` and finish in one go |
| Redirect page won't load     | Expected! Copy the `code=` value from the address bar                    |
| Empty dashboard              | Run `npm run db:init`, then click **Run triage**                         |
| Weird classifications        | Tune the prompt in `lib/claude/classify.ts`                              |
| Changes not saved            | `sql.js` keeps the DB in memory. Call `saveDb()` after every write       |

---

## 🤝 Contributing

Issues and pull requests are welcome!

## 📄 License

No license specified yet. Add a `LICENSE` file to clarify how others can use this project.
