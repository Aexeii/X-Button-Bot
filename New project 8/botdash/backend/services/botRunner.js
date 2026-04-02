// services/botRunner.js - Playwright automation service
const { chromium } = require('playwright');
const db = require('../db/database');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const SCREENSHOTS_DIR = path.join(__dirname, '../screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

/**
 * Core bot runner function.
 * Launches a headless browser, navigates to the target URL,
 * applies cookies, and clicks the configured button selector.
 *
 * @param {string} userId - The user ID to run the bot for
 * @param {string} trigger - 'manual' or 'scheduled'
 * @returns {Object} - Run result with status, log ID, etc.
 */
async function runBot(userId, trigger = 'manual') {
  const runId = uuidv4();
  const startTime = Date.now();

  // Fetch user config from database
  const config = db.prepare(`
    SELECT * FROM bot_configs WHERE user_id = ?
  `).get(userId);

  if (!config) {
    throw new Error('No bot configuration found for this user.');
  }

  if (!config.target_url || !config.button_selector) {
    throw new Error('Bot configuration incomplete. Please set a target URL and button selector.');
  }

  // Insert initial 'running' log entry
  db.prepare(`
    INSERT INTO bot_logs (user_id, run_id, status, trigger, started_at)
    VALUES (?, ?, 'running', ?, CURRENT_TIMESTAMP)
  `).run(userId, runId, trigger);

  let browser = null;
  let screenshotPath = null;

  try {
    // Launch headless Chromium
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/121.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 720 },
    });

    // Apply stored cookies if any
    if (config.cookies && config.cookies !== '[]') {
      try {
        const cookies = JSON.parse(config.cookies);
        if (Array.isArray(cookies) && cookies.length > 0) {
          await context.addCookies(cookies);
        }
      } catch (e) {
        console.warn('Failed to parse cookies:', e.message);
      }
    }

    const page = await context.newPage();

    // Navigate to target URL
    console.log(`[Bot ${runId}] Navigating to: ${config.target_url}`);
    await page.goto(config.target_url, {
      waitUntil: 'networkidle',
      timeout: 30000,
    });

    // Wait for selector to appear
    console.log(`[Bot ${runId}] Waiting for selector: ${config.button_selector}`);
    await page.waitForSelector(config.button_selector, { timeout: 15000 });

    // Click the button
    await page.click(config.button_selector);
    console.log(`[Bot ${runId}] Button clicked successfully`);

    // Wait briefly for any post-click action
    await page.waitForTimeout(2000);

    // Take screenshot as proof
    const screenshotFilename = `${runId}.png`;
    screenshotPath = path.join(SCREENSHOTS_DIR, screenshotFilename);
    await page.screenshot({ path: screenshotPath, fullPage: false });

    await browser.close();

    const duration = Date.now() - startTime;

    // Update log entry to success
    db.prepare(`
      UPDATE bot_logs SET
        status = 'success',
        screenshot_path = ?,
        duration_ms = ?,
        completed_at = CURRENT_TIMESTAMP
      WHERE run_id = ?
    `).run(screenshotFilename, duration, runId);

    console.log(`[Bot ${runId}] Completed in ${duration}ms`);

    return { success: true, runId, duration };

  } catch (error) {
    if (browser) await browser.close().catch(() => {});

    const duration = Date.now() - startTime;
    const errorMessage = error.message || 'Unknown error occurred';

    // Update log entry to failure
    db.prepare(`
      UPDATE bot_logs SET
        status = 'failure',
        error_message = ?,
        duration_ms = ?,
        completed_at = CURRENT_TIMESTAMP
      WHERE run_id = ?
    `).run(errorMessage, duration, runId);

    console.error(`[Bot ${runId}] Failed:`, errorMessage);

    return { success: false, runId, error: errorMessage, duration };
  }
}

/**
 * Get bot status summary for a user
 */
function getBotStatus(userId) {
  const config = db.prepare('SELECT * FROM bot_configs WHERE user_id = ?').get(userId);
  const lastRun = db.prepare(`
    SELECT * FROM bot_logs WHERE user_id = ? ORDER BY started_at DESC LIMIT 1
  `).get(userId);

  const stats = db.prepare(`
    SELECT
      COUNT(*) as total_runs,
      SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful_runs,
      SUM(CASE WHEN status = 'failure' THEN 1 ELSE 0 END) as failed_runs
    FROM bot_logs WHERE user_id = ? AND status != 'running'
  `).get(userId);

  const isCurrentlyRunning = db.prepare(`
    SELECT id FROM bot_logs WHERE user_id = ? AND status = 'running' LIMIT 1
  `).get(userId);

  return {
    isEnabled: config?.is_enabled === 1,
    isRunning: !!isCurrentlyRunning,
    lastRun,
    config: config ? {
      targetUrl: config.target_url,
      buttonSelector: config.button_selector,
      cronSchedule: config.cron_schedule,
      isEnabled: config.is_enabled === 1,
    } : null,
    stats: {
      totalRuns: stats?.total_runs || 0,
      successfulRuns: stats?.successful_runs || 0,
      failedRuns: stats?.failed_runs || 0,
      successRate: stats?.total_runs > 0
        ? Math.round((stats.successful_runs / stats.total_runs) * 100)
        : 0,
    },
  };
}

module.exports = { runBot, getBotStatus };
