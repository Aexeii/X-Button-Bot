# ⚡ BotDash — Playwright Automation Dashboard

A production-quality, full-stack dashboard for managing a Playwright-based automation bot that logs into a website via Discord OAuth and clicks a button on a daily schedule.

---

## 📸 Features

- **Discord OAuth2 login** — secure, session-based authentication
- **Real-time bot status** — polling every 5 seconds with live status indicators
- **Manual trigger** — run the bot on demand with one click
- **Daily scheduling** — cron-based automation with preset options (9am, 12pm, 6pm, custom)
- **Full run logs** — paginated history with status, duration, and error details
- **Session cookies** — securely store browser cookies for pre-authenticated sessions
- **Dark, modern UI** — inspired by Linear, Vercel, and Stripe; built with Tailwind CSS
- **Toast notifications** — for all actions (trigger, save, toggle, etc.)
- **Confirmation dialogs** — for destructive or critical actions
- **Loading skeletons** — polished loading states everywhere
- **Responsive** — works on desktop and mobile

---

## 🗂 Project Structure

```
botdash/
├── backend/                    # Node.js + Express API
│   ├── db/
│   │   └── database.js         # SQLite schema + initialization
│   ├── middleware/
│   │   └── auth.js             # requireAuth middleware
│   ├── routes/
│   │   ├── auth.js             # Discord OAuth2 routes
│   │   ├── bot.js              # Bot trigger, toggle, logs
│   │   └── settings.js         # Config + cookie management
│   ├── services/
│   │   ├── botRunner.js        # Playwright automation engine
│   │   └── scheduler.js        # node-cron scheduler
│   ├── screenshots/            # Auto-created: post-run screenshots
│   ├── .env.example            # ← Copy to .env and fill in
│   ├── server.js               # Express app entry point
│   └── package.json
│
├── frontend/                   # React + Vite + Tailwind
│   ├── src/
│   │   ├── components/
│   │   │   ├── UI.jsx          # Shared components (cards, badges, modals…)
│   │   │   ├── Sidebar.jsx     # Navigation sidebar
│   │   │   ├── Layout.jsx      # Dashboard shell
│   │   │   └── ProtectedRoute.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js      # Auth context + hook
│   │   │   └── useBotStatus.js # Polling hook for bot status
│   │   ├── lib/
│   │   │   └── api.js          # Axios client with session cookies
│   │   ├── pages/
│   │   │   ├── Login.jsx       # Landing + Discord login page
│   │   │   ├── Overview.jsx    # Dashboard overview + stats
│   │   │   ├── BotControl.jsx  # Trigger + toggle automation
│   │   │   ├── Logs.jsx        # Run history with filtering
│   │   │   └── Settings.jsx    # URL, selector, cookies
│   │   ├── App.jsx             # Router setup
│   │   ├── main.jsx            # Entry point
│   │   └── index.css           # Tailwind + custom styles
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
└── package.json                # Root-level helper scripts
```

---

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 18+ 
- npm 9+
- A Discord Application (for OAuth)

### 2. Create a Discord Application

1. Go to [https://discord.com/developers/applications](https://discord.com/developers/applications)
2. Click **New Application** → give it a name
3. Go to **OAuth2** → **General**
4. Copy your **Client ID** and **Client Secret**
5. Under **Redirects**, add: `http://localhost:3001/auth/discord/callback`
6. Save changes

### 3. Install Dependencies

```bash
# From the project root:
npm run install:all

# Or manually:
cd backend && npm install
cd ../frontend && npm install
```

### 4. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
DISCORD_CLIENT_ID=your_client_id_here
DISCORD_CLIENT_SECRET=your_client_secret_here
DISCORD_REDIRECT_URI=http://localhost:3001/auth/discord/callback

SESSION_SECRET=some_long_random_string_here

PORT=3001
FRONTEND_URL=http://localhost:5173
```

### 5. Install Playwright Browsers

```bash
cd backend
npx playwright install chromium
```

### 6. Start Development Servers

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd backend
npm run dev
# Runs on http://localhost:3001

# Terminal 2 — Frontend
cd frontend
npm run dev
# Runs on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## ⚙️ Configuration Guide

### Bot Setup

After logging in:

1. Go to **Settings**
2. Set the **Target URL** — the page the bot should navigate to
3. Set the **Button Selector** — a CSS selector or XPath for the button to click
   - Examples: `#claim-btn`, `.daily-reward`, `//button[contains(text(),'Claim')]`
4. Choose a **Schedule** (or set a custom cron expression)
5. Optionally paste **Session Cookies** exported from your browser
6. Save → go to **Bot Control** → Enable automation or trigger manually

### Cookie Export

The bot supports pre-authenticated sessions via cookies. To export:

1. Log into the target site in Chrome
2. Install [Cookie-Editor](https://chrome.google.com/webstore/detail/cookie-editor/hlkenndednhfkekhgcdicdfddnkalmdm) extension
3. Export → JSON → paste into the Settings cookie field

Cookie format expected:
```json
[
  { "name": "session_id", "value": "abc123", "domain": "example.com" },
  { "name": "auth_token",  "value": "xyz789", "domain": "example.com" }
]
```

---

## 🌐 API Routes

### Auth
| Method | Path | Description |
|--------|------|-------------|
| GET | `/auth/discord` | Start Discord OAuth2 flow |
| GET | `/auth/discord/callback` | OAuth2 callback |
| GET | `/auth/me` | Get current user |
| POST | `/auth/logout` | Destroy session |

### Bot
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/bot/status` | Status, stats, last run |
| POST | `/api/bot/trigger` | Manually run the bot |
| POST | `/api/bot/toggle` | Enable/disable schedule |
| GET | `/api/bot/logs` | Paginated run logs |

### Settings
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/settings` | Get bot config |
| PUT | `/api/settings` | Update URL, selector, schedule |
| PUT | `/api/settings/cookies` | Update cookies |
| DELETE | `/api/settings/cookies` | Clear cookies |

---

## 🚢 Production Deployment

### Environment Changes

In `backend/.env`:
```env
NODE_ENV=production
DISCORD_REDIRECT_URI=https://yourdomain.com/auth/discord/callback
FRONTEND_URL=https://yourdomain.com
SESSION_SECRET=<very long random string, 64+ chars>
```

Update Discord OAuth2 redirect URI in the Discord developer portal.

### Building the Frontend

```bash
cd frontend
npm run build
# Output in frontend/dist/
```

Serve `frontend/dist/` with nginx or let Express serve it:

```js
// Add to server.js for production
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});
```

### Process Management

```bash
npm install -g pm2
cd backend
pm2 start server.js --name botdash
pm2 save
pm2 startup
```

---

## 🔒 Security Notes

- Session cookies are `httpOnly` and `secure` in production
- Discord secrets are stored only in `.env` (never committed)
- Bot cookies stored in SQLite are access-controlled per user
- All API routes require authenticated sessions
- Helmet.js adds security headers automatically

---

## 🧩 Extending BotDash

- **Multiple bots per user**: extend `bot_configs` to support multiple rows per user
- **Webhooks**: add a Discord webhook URL in settings to get notified on failures
- **Screenshot viewer**: expose a `/screenshots/:filename` route and display inline in logs
- **Multi-user admin**: add a simple admin role check to view all users' bots

---

## 📄 License

MIT — use freely, modify, and deploy.
