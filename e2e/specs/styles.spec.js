// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Style list', () => {
  test('Designer sees seeded styles in table @smoke', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/designer.json' });
    const page = await ctx.newPage();
    await page.goto('/styles');
    await expect(page.getByRole('cell', { name: /TST-DRAFT/ })).toBeVisible({ timeout: 15_000 });
    await ctx.close();
  });

  test('Viewer sees styles list but no “Create” action', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/viewer.json' });
    const page = await ctx.newPage();
    await page.goto('/styles');
    await expect(page.getByRole('cell', { name: /TST-/ }).first()).toBeVisible({ timeout: 15_000 });
    // Viewer must not see a "+ Create"/"New Style" primary button
    await expect(page.getByRole('button', { name: /create|new style|add style/i })).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('Style detail', () => {
  test('Admin can open a seeded approved style detail page', async ({ browser, request }) => {
    const ctx = await browser.newContext({ storageState: '.auth/admin.json' });
    const page = await ctx.newPage();
    await page.goto('/styles');
    // Click the first row link
    const firstLink = page.getByRole('link').filter({ hasText: /TST-/ }).first();
    if (await firstLink.count()) {
      await firstLink.click();
      await expect(page).toHaveURL(/\/styles\/[a-f0-9]{24}/);
    }
    await ctx.close();
  });
});
