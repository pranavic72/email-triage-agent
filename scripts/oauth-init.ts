import { google } from "googleapis";
import * as readline from "readline";
import * as fs from "fs";
import * as path from "path";

const CREDENTIALS_PATH = path.join(process.cwd(), "credentials.json");
const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
];

async function main() {
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    console.error(
      "\n❌  credentials.json not found in project root.",
      "\n    Follow docs/gmail-setup.md to download it from Google Cloud Console.\n"
    );
    process.exit(1);
  }

  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, "utf-8"));
  const { client_id, client_secret, redirect_uris } = credentials.installed;

  const oAuth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    redirect_uris[0]
  );

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent", // force refresh_token to be returned every time
  });

  console.log("\n── Gmail OAuth Setup ──────────────────────────────────────");
  console.log("\n1. Open this URL in your browser:\n");
  console.log("  ", authUrl);
  console.log(
    "\n2. Sign in with your Gmail account and click Allow.",
    "\n3. You'll be redirected to a localhost URL that won't load — that's fine.",
    "\n4. Copy the `code=` value from that URL and paste it below.\n"
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const code = await new Promise<string>((resolve) => {
    rl.question("Paste the code here: ", (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

  try {
    const { tokens } = await oAuth2Client.getToken(code);

    if (!tokens.access_token || !tokens.refresh_token) {
      console.error(
        "\n❌  Token exchange failed — missing access_token or refresh_token.",
        "\n    Try running the script again. Make sure you used prompt: consent.\n"
      );
      process.exit(1);
    }

    console.log(
      "\n── Success! Add these three lines to your .env.local ──────────\n"
    );
    console.log(`GMAIL_ACCESS_TOKEN=${tokens.access_token}`);
    console.log(`GMAIL_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log(`GMAIL_TOKEN_EXPIRY=${tokens.expiry_date ?? ""}`);
    console.log(
      "\n────────────────────────────────────────────────────────────────",
      "\n\nNext steps:",
      "\n  1. Paste the three lines above into .env.local",
      "\n  2. Run:  npm run db:init",
      "\n  3. Run:  npm run dev",
      "\n  4. In another terminal: curl -X POST http://localhost:3000/api/triage\n"
    );
  } catch (err: any) {
    console.error("\n❌  Failed to exchange code for tokens:", err.message);
    console.error(
      "    The code may have expired (they last ~10 minutes). Run the script again.\n"
    );
    process.exit(1);
  }
}

main();
