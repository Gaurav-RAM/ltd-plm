#!/usr/bin/env node
/**
 * Dev DB seeder.
 *
 * Wraps server/utils/seedData.js with a production safety guard so the
 * idempotent fixture data (users, seasons, mills, fabrics, trims, artworks,
 * colors, vendors, styles, BOMs, specs, allocations, samples, costings,
 * approvals) is populated against the MONGODB_URI in the environment.
 *
 * Usage:
 *   npm run seed:dev               # interactive confirm
 *   npm run seed:dev -- --yes      # skip confirm (CI / scripted)
 *
 * Refuses to run if MONGODB_URI looks like a production database. Override
 * the check by exporting ALLOW_PROD_SEED=1 (do not do this lightly).
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const readline = require('readline');

const uri = process.env.MONGODB_URI || '';
if (!uri) {
  console.error('MONGODB_URI is not set. Aborting.');
  process.exit(1);
}

const looksLikeProd =
  /\bprod(uction)?\b/i.test(uri) ||
  /\bprd\b/i.test(uri) ||
  /\blive\b/i.test(uri);

if (looksLikeProd && process.env.ALLOW_PROD_SEED !== '1') {
  console.error('Refusing to seed: MONGODB_URI looks like a production database.');
  console.error('Set ALLOW_PROD_SEED=1 to override (not recommended).');
  console.error(`URI: ${redact(uri)}`);
  process.exit(1);
}

function redact(s) {
  return s.replace(/(mongodb(?:\+srv)?:\/\/)([^:]+):([^@]+)@/i, '$1$2:***@');
}

async function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => {
    rl.close();
    resolve(answer.trim().toLowerCase());
  }));
}

(async () => {
  const skipConfirm =
    process.argv.includes('--yes') ||
    process.argv.includes('-y') ||
    process.env.CI === 'true' ||
    !process.stdin.isTTY;

  console.log(`Target DB: ${redact(uri)}`);

  if (!skipConfirm) {
    const answer = await confirm('Seed this database with idempotent dev fixtures? [y/N] ');
    if (answer !== 'y' && answer !== 'yes') {
      console.log('Aborted.');
      process.exit(0);
    }
  }

  // The seed script handles its own connect + process.exit.
  require('../utils/seedData.js');
})();
