# Gmail API setup

This is the only manual setup step. Do it once.

## 1. Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click "New Project" → name it anything (e.g. `email-triage-agent`)
3. Select the project

## 2. Enable the Gmail API

1. Go to **APIs & Services → Library**
2. Search "Gmail API"
3. Click it → click **Enable**

## 3. Create OAuth credentials

1. Go to **APIs & Services → Credentials**
2. Click **+ Create Credentials → OAuth client ID**
3. If prompted to configure the consent screen:
   - Choose **External** → fill in app name and your email → Save
   - Add your Gmail address as a **test user**
4. Back in Create Credentials:
   - Application type: **Desktop app**
   - Name: anything
   - Click **Create**
5. Download the JSON → save it as `credentials.json` in the project root

## 4. Run the OAuth flow (first time only)

```bash
npx tsx scripts/oauth-init.ts
```

This opens a browser, asks you to authorize, then saves your tokens to `.env.local`.

> If you haven't created `scripts/oauth-init.ts` yet, ask Claude to generate it —
> it's a one-time script that runs the OAuth flow and prints the tokens to paste into `.env.local`.

## 5. Verify

```bash
npm run db:init
npm run dev
```

Then in another terminal:

```bash
curl -X POST http://localhost:3000/api/triage
```

You should see `{ "processed": N }` in the response.

---

## Scopes used

- `gmail.readonly` — read emails
- `gmail.send` — send replies

These are the minimum required. The app never deletes or modifies emails.
