const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const { rateLimit } = require('express-rate-limit');
const { createMailer } = require('./services/mailer');
const { createAuthRouter } = require('./routes/auth');
const { createScanRouter } = require('./routes/scans');
const { createUserRouter } = require('./routes/user');
const { createLearningRouter } = require('./routes/learning');
const { createAdminRouter } = require('./routes/admin');
const errorHandler = require('./middleware/errorHandler');

function createApp(env, dependencies = {}) {
  const app = express();
  const mailer = dependencies.mailer || createMailer(env);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'] }));
  app.use(express.json({ limit: '20kb', strict: true }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use(rateLimit({
    windowMs: env.API_RATE_LIMIT_WINDOW_MS, limit: env.API_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7', legacyHeaders: false
  }));
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7', legacyHeaders: false
  });
  app.use('/api/auth', createAuthRouter(env, mailer, authLimiter));
  app.use('/api/scans', createScanRouter(env));
  app.use('/api/user', createUserRouter(env));
  app.use('/api/learning', createLearningRouter(env));
  app.use('/api/admin', createAdminRouter(env));
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
