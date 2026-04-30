const { connect, disconnect, clearDatabase } = require('./db');
const { seedFixtures } = require('./seed');
const { buildApp } = require('./app');

async function setupTestEnv() {
  await connect();
  const app = buildApp();
  const fixtures = await seedFixtures();
  return { app, fixtures };
}

async function teardownTestEnv() {
  await disconnect();
}

module.exports = { setupTestEnv, teardownTestEnv, clearDatabase };
