const test = require('node:test');
const assert = require('node:assert/strict');
const { scanUrl, scanEmail, scanSms } = require('../src/services/scanners');

test('URL scanner returns explainable, bounded score and expected response fields', () => {
  const result = scanUrl('http://account-verify.example.test/login?next=1');
  assert.equal(result.type, 'url');
  assert.equal(result.category, 'suspicious');
  assert.ok(result.score >= 30 && result.score <= 100);
  assert.ok(result.reasons.some((reason) => reason.includes('unencrypted HTTP')));
  assert.ok(result.indicators.length > 0);
  assert.ok(result.recommendations.length > 0);
  assert.ok(result.createdAt instanceof Date);
});

test('email and SMS heuristics flag pressure and credential/payment requests', () => {
  const message = 'Urgent: verify your account immediately or it will be suspended. Pay with a gift card at https://unknown.invalid';
  const email = scanEmail(message);
  const sms = scanSms(message);
  assert.equal(email.type, 'email');
  assert.equal(sms.type, 'sms');
  assert.equal(email.score, sms.score);
  assert.equal(email.category, 'phishing');
  assert.ok(email.reasons.some((reason) => reason.includes('credentials or verification codes')));
});

test('unflagged content is not represented as a guarantee of safety', () => {
  const result = scanEmail('The team lunch is at noon tomorrow.');
  assert.equal(result.score, 0);
  assert.equal(result.category, 'safe');
  assert.match(result.reasons[0], /does not prove the content is safe/);
  assert.ok(result.recommendations.some((item) => item.includes('not a guarantee')));
});

test('scanner rejects empty input and flags malformed or unsupported URLs', () => {
  assert.throws(() => scanSms('  '), TypeError);
  const result = scanUrl('javascript:alert(1)');
  assert.ok(result.score > 0);
  assert.ok(result.reasons.some((reason) => reason.includes('Malformed')));
});

test('URL heuristics flag lookalike brand hostnames and obscured URL encoding', () => {
  const result = scanUrl('https://paypal-support.example/%2faccount%40confirm%2ehtml');
  assert.ok(result.reasons.some((reason) => reason.includes('familiar brand name')));
  assert.ok(result.reasons.some((reason) => reason.includes('percent-encoding')));
  assert.ok(result.score >= 30);
});

test('message heuristics flag shortened links and suspicious sender formatting', () => {
  const result = scanEmail('From: Bank Support <bankhelp@gmail.com>\nPlease verify your account: https://bit.ly/claim');
  assert.ok(result.reasons.some((reason) => reason.includes('consumer email provider')));
  assert.ok(result.reasons.some((reason) => reason.includes('shortened link')));
});
