# Discord OAuth Daily Button Bot

This project uses Playwright to:

1. Open a target website
2. Log in through Discord OAuth
3. Reach the dashboard
4. Click a configured button once
5. Repeat every 24 hours
6. Prevent duplicate clicks on the same day

## Files

- `bot.js`: main automation script
- `.env.example`: configuration template
- `package.json`: Node.js dependencies and start script

## Setup

### 1. Install Node.js

Use Node.js 18 or newer.

### 2. Install dependencies

Run:

```powershell
npm install
npx playwright install chromium
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and update the values:

```powershell
Copy-Item .env.example .env
```

Required values:

- `WEBSITE_URL`: the site to open
- `DASHBOARD_URL_CONTAINS`: unique URL fragment that confirms login worked
- `DISCORD_LOGIN_BUTTON_SELECTOR`: selector for the site's Discord login button
- `BUTTON_SELECTOR`: selector for the button to click after login

Optional values:

- `DISCORD_EMAIL` and `DISCORD_PASSWORD`: used if the script needs to log in on Discord directly
- `HEADLESS=false`: useful for the first run to watch the flow and manually complete MFA or CAPTCHA if needed

## How session persistence works

- Playwright stores authenticated browser state in `./data/storage-state.json`
- If that file is valid, the script reuses the session and skips login
- If the session expires, the bot runs the login flow again

## How duplicate prevention works

- The script writes the last successful click date to `./data/run-state.json`
- If it already clicked today, it logs a skip and does nothing

## Run the bot

```powershell
npm start
```

The bot keeps running and wakes up every `INTERVAL_HOURS`.

## Recommended first run

For OAuth-based login, do the first run with a visible browser:

```powershell
$env:HEADLESS="false"
npm start
```

If Discord requires MFA, device approval, or shows a CAPTCHA, complete it manually once. The resulting session will be stored and reused on later runs.

## Notes on selectors

Examples:

- CSS selector: `#claim-button`
- CSS selector: `.panel .submit`
- Text selector: `text="Claim Reward"`

If the target site UI changes, update the selectors in `.env`.

## Logging

- Console output is printed for every run
- Persistent logs are written to `./logs/bot.log`

## Error handling included

The script handles these cases:

- page load timeouts
- login failures
- expired sessions
- missing button
- CAPTCHA detection
- selector changes that break automation

## Operational note

Keep this aligned with the target website's terms and Discord's terms. CAPTCHA handling is intentionally not bypassed; the script stops and logs the issue instead.
