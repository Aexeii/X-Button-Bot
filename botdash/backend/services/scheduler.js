// services/scheduler.js - Cron job scheduler for automated daily runs
const cron = require('node-cron');
const db = require('../db/database');
const { runBot } = require('./botRunner');

// Map of userId -> cron task
const activeTasks = new Map();

/**
 * Start a scheduled cron job for a specific user.
 * Uses the cron_schedule from their bot_config.
 */
function scheduleUser(userId, cronSchedule) {
  // Stop existing task if any
  stopUserSchedule(userId);

  if (!cron.validate(cronSchedule)) {
    console.error(`Invalid cron schedule for user ${userId}: ${cronSchedule}`);
    return;
  }

  const task = cron.schedule(cronSchedule, async () => {
    console.log(`[Scheduler] Running scheduled bot for user: ${userId}`);
    try {
      await runBot(userId, 'scheduled');
    } catch (err) {
      console.error(`[Scheduler] Error running bot for user ${userId}:`, err.message);
    }
  }, {
    timezone: 'UTC',
  });

  activeTasks.set(userId, task);
  console.log(`[Scheduler] Scheduled bot for user ${userId} at: ${cronSchedule}`);
}

/**
 * Stop and remove a user's scheduled task
 */
function stopUserSchedule(userId) {
  if (activeTasks.has(userId)) {
    activeTasks.get(userId).destroy();
    activeTasks.delete(userId);
    console.log(`[Scheduler] Stopped schedule for user: ${userId}`);
  }
}

/**
 * On startup, load all enabled bot configs and schedule them
 */
function initializeScheduler() {
  const enabledConfigs = db.prepare(`
    SELECT user_id, cron_schedule FROM bot_configs WHERE is_enabled = 1
  `).all();

  for (const config of enabledConfigs) {
    scheduleUser(config.user_id, config.cron_schedule);
  }

  console.log(`[Scheduler] Initialized ${enabledConfigs.length} scheduled bot(s)`);
}

module.exports = { scheduleUser, stopUserSchedule, initializeScheduler };
