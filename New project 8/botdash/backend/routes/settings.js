// routes/settings.js - Bot configuration/settings API routes
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { scheduleUser, stopUserSchedule } = require('../services/scheduler');
const db = require('../db/database');

const router = express.Router();

router.use(requireAuth);

/**
 * GET /api/settings
 * Returns the user's current bot configuration (excluding sensitive cookie data)
 */
router.get('/', (req, res) => {
  const config = db.prepare(`
    SELECT id, target_url, button_selector, is_enabled, cron_schedule, updated_at
    FROM bot_configs WHERE user_id = ?
  `).get(req.session.userId);

  if (!config) {
    return res.status(404).json({ error: 'Configuration not found.' });
  }

  // Return cookie count but not actual values for security
  const cookieData = db.prepare('SELECT cookies FROM bot_configs WHERE user_id = ?')
    .get(req.session.userId);

  let cookieCount = 0;
  try {
    cookieCount = JSON.parse(cookieData?.cookies || '[]').length;
  } catch {}

  res.json({ ...config, cookieCount });
});

/**
 * PUT /api/settings
 * Update bot configuration fields
 */
router.put('/', (req, res) => {
  const userId = req.session.userId;
  const { targetUrl, buttonSelector, cronSchedule } = req.body;

  // Validate required fields
  if (!targetUrl || !buttonSelector) {
    return res.status(400).json({ error: 'Target URL and button selector are required.' });
  }

  // Validate URL format
  try {
    new URL(targetUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid URL format. Include http:// or https://' });
  }

  // Validate cron schedule if provided
  const cron = require('node-cron');
  const schedule = cronSchedule || '0 9 * * *';
  if (!cron.validate(schedule)) {
    return res.status(400).json({ error: 'Invalid cron schedule format.' });
  }

  db.prepare(`
    UPDATE bot_configs SET
      target_url = ?,
      button_selector = ?,
      cron_schedule = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE user_id = ?
  `).run(targetUrl, buttonSelector, schedule, userId);

  // Re-schedule if enabled, because cron may have changed
  const config = db.prepare('SELECT is_enabled FROM bot_configs WHERE user_id = ?').get(userId);
  if (config.is_enabled) {
    scheduleUser(userId, schedule);
  }

  res.json({ success: true, message: 'Configuration saved successfully.' });
});

/**
 * PUT /api/settings/cookies
 * Update stored session cookies (sent as JSON array)
 */
router.put('/cookies', (req, res) => {
  const { cookies } = req.body;

  if (!Array.isArray(cookies)) {
    return res.status(400).json({ error: 'Cookies must be a JSON array.' });
  }

  // Basic validation: each cookie should have name and value
  const isValid = cookies.every(c => typeof c.name === 'string' && typeof c.value === 'string');
  if (!isValid) {
    return res.status(400).json({ error: 'Each cookie must have name and value fields.' });
  }

  db.prepare(`
    UPDATE bot_configs SET cookies = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?
  `).run(JSON.stringify(cookies), req.session.userId);

  res.json({ success: true, cookieCount: cookies.length, message: 'Cookies updated successfully.' });
});

/**
 * DELETE /api/settings/cookies
 * Clear all stored cookies
 */
router.delete('/cookies', (req, res) => {
  db.prepare(`
    UPDATE bot_configs SET cookies = '[]', updated_at = CURRENT_TIMESTAMP WHERE user_id = ?
  `).run(req.session.userId);

  res.json({ success: true, message: 'Cookies cleared.' });
});

module.exports = router;
