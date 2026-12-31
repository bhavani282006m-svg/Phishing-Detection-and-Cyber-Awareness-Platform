require('dotenv').config();
const { loadEnv } = require('./config/env');
const { connectDatabase } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);
  const server = createApp(env).listen(env.PORT, () => {
    console.log(`PhishGuard API listening on port ${env.PORT}`);
  });
  const shutdown = () => server.close(async () => {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
    process.exit(0);
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error(`Unable to start PhishGuard API: ${err.message}`);
  process.exit(1);
});
