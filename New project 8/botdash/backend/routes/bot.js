// routes/bot.js - Bot control and status API routes
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { runBot, getBotStatus } = require('../services/botRunner');
const { scheduleUser, stopUserSchedule } = require('../services/scheduler');
const db = require('../db/database');

const router = express.Router();

// All bot routes require authentication
router.use(requireAuth);

/**
 * GET /api/bot/status
 * Returns the bot's current status, last run, and stats
 */
router.get('/status', (req, res) => {
  try {
    const status = getBotStatus(req.session.userId);
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/bot/trigger
 * Manually triggers the bot to run immediately
 */
router.post('/trigger', async (req, res) => {
  const userId = req.session.userId;

  // Check if already running
  const running = db.prepare(`
    SELECT id FROM bot_logs WHERE user_id = ? AND status = 'running' LIMIT 1
  `).get(userId);

  if (running) {
    return res.status(409).json({ error: 'Bot is already running. Please wait for it to finish.' });
  }

  try {
    // Don't await - start the run asynchronously so response returns immediately
    res.json({ success: true, message: 'Bot triggered successfully. Check logs for progress.' });

    // Run in background
    runBot(userId, 'manual').catch(err => {
      console.error(`Background bot run failed for ${userId}:`, err.message);
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/bot/toggle
 * Enable or disable the daily automation schedule
 */
router.post('/toggle', (req, res) => {
  const userId = req.session.userId;

  const config = db.prepare('SELECT * FROM bot_configs WHERE user_id = ?').get(userId);
  if (!config) {
    return res.status(404).json({ error: 'Bot configuration not found.' });
  }

  const newState = config.is_enabled ? 0 : 1;

  db.prepare(`
    UPDATE bot_configs SET is_enabled = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?
  `).run(newState, userId);

  // Start or stop the cron schedule
  if (newState === 1) {
    scheduleUser(userId, config.cron_schedule);
  } else {
    stopUserSchedule(userId);
  }

  res.json({
    success: true,
    isEnabled: newState === 1,
    message: newState === 1 ? 'Daily automation enabled.' : 'Daily automation disabled.',
  });
});

/**
 * GET /api/bot/logs
 * Returns paginated bot run logs for the authenticated user
 */
router.get('/logs', (req, res) => {
  const userId = req.session.userId;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 20);
  const offset = (page - 1) * limit;
  const statusFilter = req.query.status; // optional filter: 'success' | 'failure' | 'running'

  let whereClause = 'WHERE user_id = ?';
  const params = [userId];

  if (statusFilter && ['success', 'failure', 'running'].includes(statusFilter)) {
    whereClause += ' AND status = ?';
    params.push(statusFilter);
  }

  const logs = db.prepare(`
    SELECT id, run_id, status, trigger, error_message, duration_ms, started_at, completed_at
    FROM bot_logs
    ${whereClause}
    ORDER BY started_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const total = db.prepare(`
    SELECT COUNT(*) as count FROM bot_logs ${whereClause}
  `).get(...params);

  res.json({
    logs,
    pagination: {
      page,
      limit,
      total: total.count,
      totalPages: Math.ceil(total.count / limit),
    },
  });
});

module.exports = router;
