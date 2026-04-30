// @ts-check
// Global Playwright setup — signs in each canonical role via the real
// login form and persists storageState to .auth/<role>.json so test files
// can attach `storageState` per project/spec.
const { test, expect, request } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROLES = require('./roles');

const AUTH_DIR = path.resolve(__dirname, '.auth');
fs.mkdirSync(AUTH_DIR, { recursive: true });

test.describe.configure({ mode: 'serial' });

test('Backend health check', async ({ request: api }) => {
  const res = await api.get(`${process.env.E2E_API_URL || 'http://localhost:5001'}/api/health`);
  expect(res.ok()).toBeTruthy();
});

for (const role of ROLES) {
  test(`Sign in as ${role.name}`, async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Email').fill(role.email);
    await page.getByPlaceholder('Password').fill(role.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    // NB: LoginPage hard-codes navigate('/') for everyone (including vendors)
    // — see audit finding F4. We just wait until we leave /login.
    await expect(page).not.toHaveURL(/\/login$/, { timeout: 15_000 });

    // Storage includes a `token` in localStorage from AuthContext
    await page.waitForFunction(() => !!window.localStorage.getItem('token'));

    await page.context().storageState({ path: path.join(AUTH_DIR, `${role.key}.json`) });
  });
}
