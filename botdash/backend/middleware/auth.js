// middleware/auth.js - Authentication middleware
/**
 * Checks if a user is authenticated via session.
 * Attach this to any route that requires login.
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized', message: 'Please log in to continue.' });
}

module.exports = { requireAuth };
