// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('User management', () => {
  test('Admin can open the Users page and see seeded users', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/admin.json' });
    const page = await ctx.newPage();
    await page.goto('/users');
    await expect(page).toHaveURL(/\/users/);
    await expect(page.getByText(/admin@ltdplm\.com/)).toBeVisible({ timeout: 15_000 });
    await ctx.close();
  });

  test('Designer is redirected away from /users', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/designer.json' });
    const page = await ctx.newPage();
    await page.goto('/users');
    await expect(page).not.toHaveURL(/\/users/);
    await ctx.close();
  });
});
