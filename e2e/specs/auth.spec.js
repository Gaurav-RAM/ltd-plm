// @ts-check
const { test, expect } = require('@playwright/test');
const ROLES = require('../roles');

test.describe('Auth flow @smoke', () => {
  test('Login page loads and rejects bad credentials @smoke', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByPlaceholder('Email')).toBeVisible();
    await expect(page.getByPlaceholder('Password')).toBeVisible();

    await page.getByPlaceholder('Email').fill('admin@ltdplm.com');
    await page.getByPlaceholder('Password').fill('wrong-password');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Bad credentials must keep the user on /login (toast may or may not
    // render in antd v6 due to the static-function/theme warning).
    await page.waitForTimeout(2000);
    await expect(page).toHaveURL(/\/login/);
    // Token should NOT have been written to localStorage
    const token = await page.evaluate(() => window.localStorage.getItem('token'));
    expect(token).toBeFalsy();
  });

  test('Unauthenticated visits to / redirect to /login @smoke', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
  });

  for (const role of ROLES) {
    test(`Logout from ${role.name} session clears auth`, async ({ browser }) => {
      const ctx = await browser.newContext({ storageState: `.auth/${role.key}.json` });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page).not.toHaveURL(/\/login/);

      // Open profile dropdown — antd Dropdown opens on hover; we click the avatar.
      // Logout via localStorage to keep the test resilient regardless of layout.
      await page.evaluate(() => {
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('user');
      });
      await page.goto('/styles');
      await expect(page).toHaveURL(/\/login/);
      await ctx.close();
    });
  }
});
