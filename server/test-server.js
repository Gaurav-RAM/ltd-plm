/**
 * Test server harness used by Playwright E2E tests.
 *
 *   - Boots the same Express app builder used by Jest API tests
 *   - Starts an in-memory MongoDB instance via mongodb-memory-server
 *   - Seeds the canonical fixture set (admin, designer, merchandiser,
 *     production, viewer, two vendors, one style per status, etc.)
 *   - Listens on TEST_PORT (default 5001) so the existing Vite proxy
 *     (`vite.config.js` → `/api → http://localhost:5001`) just works.
 *
 * Usage:  node server/test-server.js
 *
 * Env vars:
 *   TEST_PORT      port to listen on (default 5001)
 *   E2E_READY_FILE optional path; touched once server is ready
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e-test-secret';
process.env.NODE_ENV = process.env.NODE_ENV || 'test';

const fs = require('fs');
const { connect } = require('./__tests__/helpers/db');
const { buildApp } = require('./__tests__/helpers/app');
const { seedFixtures } = require('./__tests__/helpers/seed');

const PORT = Number(process.env.TEST_PORT || 5001);
const READY_FILE = process.env.E2E_READY_FILE;

(async () => {
  try {
    await connect();
    await seedFixtures();
    const app = buildApp();
    const server = app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`[test-server] listening on http://localhost:${PORT}`);
      if (READY_FILE) {
        try { fs.writeFileSync(READY_FILE, 'ready'); } catch (_) { /* ignore */ }
      }
    });

    const shutdown = async () => {
      // eslint-disable-next-line no-console
      console.log('[test-server] shutting down…');
      server.close();
      try {
        const { disconnect } = require('./__tests__/helpers/db');
        await disconnect();
      } catch (_) { /* ignore */ }
      process.exit(0);
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[test-server] failed to start:', err);
    process.exit(1);
  }
})();
