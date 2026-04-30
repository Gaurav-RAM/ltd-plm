// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Approvals page', () => {
  test('Designer sees the Approvals page tabs', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/designer.json' });
    const page = await ctx.newPage();
    await page.goto('/approvals');
    await expect(page.locator('text=/Approvals|Pending/i').first()).toBeVisible({ timeout: 15_000 });
    await ctx.close();
  });

  test('Viewer sees the Approvals page but no approve/reject buttons', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/viewer.json' });
    const page = await ctx.newPage();
    await page.goto('/approvals');
    // Buttons named "Approve" / "Reject" should not be present for viewer
    await expect(page.getByRole('button', { name: /^approve$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^reject$/i })).toHaveCount(0);
    await ctx.close();
  });
});
