// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const path = require('path');

const FRONTEND_PORT = process.env.E2E_FRONTEND_PORT || '3100';
const BACKEND_PORT  = process.env.E2E_BACKEND_PORT  || '5101';
const BASE_URL = process.env.E2E_BASE_URL || `http://localhost:${FRONTEND_PORT}`;
const API_URL  = process.env.E2E_API_URL  || `http://localhost:${BACKEND_PORT}`;

module.exports = defineConfig({
  testDir: './specs',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // shared in-memory DB → keep serial for determinism
  retries: 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: __dirname,
      testMatch: /global\.setup\.js/,
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      // Backend with in-memory Mongo + seeded fixtures
      command: 'node test-server.js',
      cwd: path.resolve(__dirname, '..', 'server'),
      port: Number(BACKEND_PORT),
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        TEST_PORT: BACKEND_PORT,
        JWT_SECRET: 'e2e-test-secret',
      },
    },
    {
      // Vite dev server — VITE_API_TARGET routes /api → backend test port
      command: `npm run dev -- --port ${FRONTEND_PORT} --strictPort`,
      cwd: path.resolve(__dirname, '..', 'client'),
      port: Number(FRONTEND_PORT),
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        VITE_API_TARGET: API_URL,
        VITE_PORT: FRONTEND_PORT,
      },
    },
  ],
  outputDir: 'test-results',
  metadata: { apiUrl: API_URL },
});
