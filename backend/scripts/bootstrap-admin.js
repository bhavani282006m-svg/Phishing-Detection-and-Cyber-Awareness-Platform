require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

async function main() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_BOOTSTRAP_KEY, MONGODB_URI, BOOTSTRAP_KEY_CONFIRM } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_BOOTSTRAP_KEY || !BOOTSTRAP_KEY_CONFIRM ||
      ADMIN_BOOTSTRAP_KEY !== BOOTSTRAP_KEY_CONFIRM || ADMIN_PASSWORD.length < 14) {
    throw new Error('Set ADMIN_EMAIL, ADMIN_PASSWORD (14+ chars), ADMIN_BOOTSTRAP_KEY and matching BOOTSTRAP_KEY_CONFIRM.');
  }
  await mongoose.connect(MONGODB_URI || 'mongodb://127.0.0.1:27017/phishguard');
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) throw new Error('An account already exists for ADMIN_EMAIL; bootstrap never changes existing roles.');
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.create({
    name: 'PhishGuard Administrator',
    email: ADMIN_EMAIL.toLowerCase(),
    passwordHash,
    role: 'admin',
    active: true,
    emailVerified: true
  });
  console.log('Admin account created.');
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
