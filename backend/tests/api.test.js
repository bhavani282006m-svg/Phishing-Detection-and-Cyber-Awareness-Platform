const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');
const { validCsrf } = require('../src/middleware/auth');

const env = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-only-secret-that-is-long-enough-for-validation',
  JWT_EXPIRES_IN: '7d',
  CLIENT_ORIGIN: 'http://localhost:5173',
  COOKIE_SECURE: false,
  COOKIE_SAME_SITE: 'lax',
  API_RATE_LIMIT_WINDOW_MS: 60000,
  API_RATE_LIMIT_MAX: 100,
  AUTH_RATE_LIMIT_MAX: 100,
  SMTP_HOST: '',
  SMTP_PORT: 587,
  SMTP_SECURE: false,
  SMTP_USER: '',
  SMTP_PASS: '',
  MAIL_FROM: 'test@example.com',
  APP_BASE_URL: 'http://localhost:5173'
};

test('health endpoint is available without database access', async () => {
  const response = await request(createApp(env)).get('/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('protected API rejects unauthenticated callers', async () => {
  const response = await request(createApp(env)).get('/api/user/profile');
  assert.equal(response.status, 401);
});

test('admin content and reporting endpoints reject unauthenticated callers', async () => {
  const app = createApp(env);
  for (const path of ['/api/admin/articles', '/api/admin/quizzes', '/api/admin/reports']) {
    const response = await request(app).get(path);
    assert.equal(response.status, 401);
  }
});

test('registration rejects weak passwords before any database operation', async () => {
  const response = await request(createApp(env)).post('/api/auth/register').send({
    name: 'Test', email: 'test@example.com', password: 'short'
  });
  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Validation failed');
});

test('CSRF token must have a valid HMAC signature', () => {
  const crypto = require('node:crypto');
  const nonce = crypto.randomBytes(24).toString('hex');
  const signature = crypto.createHmac('sha256', env.JWT_SECRET).update(nonce).digest('hex');
  assert.equal(validCsrf(`${nonce}.${signature}`, env.JWT_SECRET), true);
  assert.equal(validCsrf(`${nonce}.${signature}`, 'a-different-secret-long-enough'), false);
  assert.equal(validCsrf('not-a-token', env.JWT_SECRET), false);
});
