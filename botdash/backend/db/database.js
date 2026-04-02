// db/database.js - SQLite database setup and initialization
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './db/botdash.sqlite';

// Ensure DB directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize tables
function initializeDatabase() {
  db.exec(`
    -- Users table: stores Discord OAuth user info
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,             -- Discord user ID
      username TEXT NOT NULL,
      discriminator TEXT,
      avatar TEXT,
      email TEXT,
      access_token TEXT,
      refresh_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Bot configurations per user
    CREATE TABLE IF NOT EXISTS bot_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_url TEXT DEFAULT '',
      button_selector TEXT DEFAULT '',
      cookies TEXT DEFAULT '[]',       -- JSON array of cookie objects
      is_enabled INTEGER DEFAULT 0,    -- 1 = enabled, 0 = disabled
      cron_schedule TEXT DEFAULT '0 9 * * *', -- daily at 9am
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id)
    );

    -- Bot run logs
    CREATE TABLE IF NOT EXISTS bot_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      run_id TEXT NOT NULL UNIQUE,     -- UUID for each run
      status TEXT NOT NULL,            -- 'running' | 'success' | 'failure'
      trigger TEXT DEFAULT 'manual',   -- 'manual' | 'scheduled'
      error_message TEXT,
      screenshot_path TEXT,
      duration_ms INTEGER,             -- How long the run took
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME
    );

    -- Create indexes for common queries
    CREATE INDEX IF NOT EXISTS idx_bot_logs_user_id ON bot_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_bot_logs_started_at ON bot_logs(started_at DESC);
  `);

  console.log('✅ Database initialized');
}

initializeDatabase();

module.exports = db;
