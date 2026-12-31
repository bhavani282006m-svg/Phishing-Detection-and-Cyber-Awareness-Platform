const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

function requireAuth(env) {
  return asyncHandler(async (req, res, next) => {
    const bearer = req.get('authorization');
    const token = bearer && /^Bearer\s+/i.test(bearer)
      ? bearer.replace(/^Bearer\s+/i, '')
      : req.cookies && req.cookies.phishguard_token;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    let payload;
    try { payload = jwt.verify(token, env.JWT_SECRET); } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication' });
    }
    const user = await User.findById(payload.sub).select('+authVersion');
    if (!user || !user.active) return res.status(401).json({ error: 'Invalid or inactive account' });
    if ((payload.ver || 0) !== user.authVersion) return res.status(401).json({ error: 'Invalid or expired authentication' });
    req.user = user;

    if (!bearer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const csrfCookie = req.cookies && req.cookies.phishguard_csrf;
      const csrfHeader = req.get('x-csrf-token');
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader || !validCsrf(csrfCookie, env.JWT_SECRET)) {
        return res.status(403).json({ error: 'CSRF token required' });
      }
    }
    return next();
  });
}

function validCsrf(value, secret) {
  const parts = value.split('.');
  if (parts.length !== 2 || !/^[a-f0-9]{48}$/.test(parts[0]) || !/^[a-f0-9]{64}$/.test(parts[1])) return false;
  const expected = crypto.createHmac('sha256', secret).update(parts[0]).digest();
  const actual = Buffer.from(parts[1], 'hex');
  return crypto.timingSafeEqual(expected, actual);
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
    return next();
  };
}

module.exports = { requireAuth, requireRole, validCsrf };
