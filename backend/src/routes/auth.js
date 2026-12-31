const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const { createToken, hashToken } = require('../utils/tokens');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const audit = require('../utils/audit');
const { requireAuth } = require('../middleware/auth');

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128)
}).strict();
const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) }).strict();
const tokenSchema = z.object({ token: z.string().min(32).max(256) }).strict();
const resetSchema = tokenSchema.extend({ password: z.string().min(10).max(128) }).strict();

function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role, active: user.active, emailVerified: user.emailVerified, createdAt: user.createdAt };
}

function setSession(res, user, env) {
  const token = jwt.sign({ sub: String(user._id), role: user.role, ver: user.authVersion || 0 }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
  const secure = env.COOKIE_SECURE || env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none';
  const base = { httpOnly: true, secure, sameSite: env.COOKIE_SAME_SITE, path: '/' };
  res.cookie('phishguard_token', token, { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 });
  const csrf = createCsrfToken(env.JWT_SECRET);
  res.cookie('phishguard_csrf', csrf, {
    httpOnly: false, secure: base.secure, sameSite: base.sameSite, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function createCsrfToken(secret) {
  const crypto = require('crypto');
  const nonce = crypto.randomBytes(24).toString('hex');
  const signature = crypto.createHmac('sha256', secret).update(nonce).digest('hex');
  return `${nonce}.${signature}`;
}

function clearSession(res, env) {
  const secure = env.COOKIE_SECURE || env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none';
  const options = { path: '/', secure, sameSite: env.COOKIE_SAME_SITE };
  res.clearCookie('phishguard_token', { ...options, httpOnly: true });
  res.clearCookie('phishguard_csrf', { ...options, httpOnly: false });
}

function createAuthRouter(env, mailer, authLimiter) {
  const router = express.Router();

  router.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
    const email = req.body.email.toLowerCase();
    const existing = await User.exists({ email });
    if (existing) return res.status(409).json({ error: 'An account with that email already exists' });
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const verification = createToken();
    const user = await User.create({
      name: req.body.name, email, passwordHash,
      emailVerificationTokenHash: verification.hash,
      emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });
    try { await mailer.sendAccountLink(email, 'verify', verification.raw); }
    catch (err) { console.error('Verification email delivery failed.'); }
    await audit(req, 'auth.register', 'User', user._id);
    res.status(201).json({ message: 'Account created. If email delivery is configured, check your inbox to verify your address.', user: publicUser(user) });
  }));

  router.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash +authVersion');
    if (!user || !user.active || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.emailVerified && env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Verify your email address before signing in' });
    }
    user.lastLoginAt = new Date();
    await user.save();
    setSession(res, user, env);
    await audit(req, 'auth.login', 'User', user._id);
    return res.json({ user: publicUser(user) });
  }));

  router.post('/logout', (req, res) => {
    clearSession(res, env);
    return res.json({ message: 'Logged out' });
  });

  router.get('/me', requireAuth(env), (req, res) => res.json({ user: publicUser(req.user) }));

  router.post('/verify-email', authLimiter, validate(tokenSchema), asyncHandler(async (req, res) => {
    const user = await User.findOne({
      emailVerificationTokenHash: hashToken(req.body.token),
      emailVerificationExpiresAt: { $gt: new Date() }
    }).select('+emailVerificationTokenHash');
    if (!user) return res.status(400).json({ error: 'Verification link is invalid or expired' });
    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();
    await audit(req, 'auth.email_verified', 'User', user._id);
    return res.json({ message: 'Email verified' });
  }));

  router.post('/resend-verification', authLimiter, validate(z.object({ email: z.string().trim().email().max(254) }).strict()), asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase(), active: true, emailVerified: false });
    if (user) {
      const verification = createToken();
      user.emailVerificationTokenHash = verification.hash;
      user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();
      try { await mailer.sendAccountLink(user.email, 'verify', verification.raw); }
      catch (err) { console.error('Verification email delivery failed.'); }
    }
    return res.json({ message: 'If an unverified active account matches that email, verification instructions will be sent.' });
  }));

  router.post('/forgot-password', authLimiter, validate(z.object({ email: z.string().trim().email().max(254) }).strict()), asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email.toLowerCase(), active: true });
    if (user) {
      const reset = createToken();
      user.passwordResetTokenHash = reset.hash;
      user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();
      try { await mailer.sendAccountLink(user.email, 'reset', reset.raw); }
      catch (err) { console.error('Password reset email delivery failed.'); }
    }
    return res.json({ message: 'If an active account matches that email, password reset instructions will be sent.' });
  }));

  router.post('/reset-password', authLimiter, validate(resetSchema), asyncHandler(async (req, res) => {
    const user = await User.findOne({
      passwordResetTokenHash: hashToken(req.body.token),
      passwordResetExpiresAt: { $gt: new Date() },
      active: true
    }).select('+passwordResetTokenHash +authVersion');
    if (!user) return res.status(400).json({ error: 'Reset link is invalid or expired' });
    user.passwordHash = await bcrypt.hash(req.body.password, 12);
    user.authVersion = (user.authVersion || 0) + 1;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    clearSession(res, env);
    await audit(req, 'auth.password_reset', 'User', user._id);
    return res.json({ message: 'Password updated. Please sign in again.' });
  }));

  return router;
}

module.exports = { createAuthRouter, publicUser, setSession, clearSession };
