// routes/auth.js - Discord OAuth2 authentication routes
const express = require('express');
const axios = require('axios');
const db = require('../db/database');

const router = express.Router();

const DISCORD_API = 'https://discord.com/api/v10';

/**
 * GET /auth/discord
 * Redirects user to Discord OAuth2 consent screen
 */
router.get('/discord', (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    redirect_uri: process.env.DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify email',
  });

  res.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
});

/**
 * GET /auth/discord/callback
 * Handles Discord OAuth2 callback, exchanges code for token, saves user
 */
router.get('/discord/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect(`${process.env.FRONTEND_URL}/?error=oauth_denied`);
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await axios.post(
      `${DISCORD_API}/oauth2/token`,
      new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token, refresh_token } = tokenResponse.data;

    // Fetch the Discord user's profile
    const userResponse = await axios.get(`${DISCORD_API}/users/@me`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    const discordUser = userResponse.data;

    // Upsert user into our database
    const upsertUser = db.prepare(`
      INSERT INTO users (id, username, discriminator, avatar, email, access_token, refresh_token, updated_at)
      VALUES (@id, @username, @discriminator, @avatar, @email, @access_token, @refresh_token, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        username = excluded.username,
        discriminator = excluded.discriminator,
        avatar = excluded.avatar,
        email = excluded.email,
        access_token = excluded.access_token,
        refresh_token = excluded.refresh_token,
        updated_at = CURRENT_TIMESTAMP
    `);

    upsertUser.run({
      id: discordUser.id,
      username: discordUser.username,
      discriminator: discordUser.discriminator || '0',
      avatar: discordUser.avatar,
      email: discordUser.email || null,
      access_token,
      refresh_token: refresh_token || null,
    });

    // Ensure user has a bot_config row
    const ensureConfig = db.prepare(`
      INSERT OR IGNORE INTO bot_configs (user_id) VALUES (?)
    `);
    ensureConfig.run(discordUser.id);

    // Create session
    req.session.userId = discordUser.id;
    req.session.save(() => {
      res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
    });

  } catch (err) {
    console.error('Discord OAuth error:', err.response?.data || err.message);
    res.redirect(`${process.env.FRONTEND_URL}/?error=oauth_failed`);
  }
});

/**
 * GET /auth/me
 * Returns current authenticated user info
 */
router.get('/me', (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const user = db.prepare(`
    SELECT id, username, discriminator, avatar, email, created_at 
    FROM users WHERE id = ?
  `).get(req.session.userId);

  if (!user) {
    req.session.destroy();
    return res.status(401).json({ error: 'User not found' });
  }

  // Build Discord avatar URL
  const avatarUrl = user.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
    : `https://cdn.discordapp.com/embed/avatars/${parseInt(user.id) % 5}.png`;

  res.json({ ...user, avatarUrl });
});

/**
 * POST /auth/logout
 * Destroys the session and logs out the user
 */
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.clearCookie('botdash.sid');
    res.json({ success: true });
  });
});

module.exports = router;
