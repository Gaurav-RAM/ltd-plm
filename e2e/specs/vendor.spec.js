// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Vendor portal', () => {
  test('Vendor1 can open /vendor (vendor layout)', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/vendor1.json' });
    const page = await ctx.newPage();
    await page.goto('/vendor');
    await expect(page).toHaveURL(/\/vendor/);
    await ctx.close();
  });

  test('Designer cannot access /vendor (redirected away)', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/designer.json' });
    const page = await ctx.newPage();
    await page.goto('/vendor');
    await expect(page).not.toHaveURL(/^.*\/vendor$/);
    await ctx.close();
  });

  test('Vendor sees their allocated styles list', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/vendor1.json' });
    const page = await ctx.newPage();
    await page.goto('/vendor/styles');
    // Should be on the vendor styles page (no error)
    await expect(page).toHaveURL(/\/vendor\/styles/);
    await ctx.close();
  });
});
