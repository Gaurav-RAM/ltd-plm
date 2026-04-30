// @ts-check
const { test, expect } = require('@playwright/test');

const PAGES = [
  { path: '/seasons',  marker: /SS26|Season|Code/i },
  { path: '/fabrics',  marker: /Single Jersey|Fabric/i },
  { path: '/trims',    marker: /Sewing Thread|Trim/i },
  { path: '/artworks', marker: /Pending Print|Artwork/i },
  { path: '/colors',   marker: /White|Color/i },
  { path: '/mills',    marker: /Goldtex|Mill/i },
  { path: '/vendors',  marker: /Goldtex Garments|Vendor/i },
];

for (const p of PAGES) {
  test(`Designer sees ${p.path} content`, async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: '.auth/designer.json' });
    const page = await ctx.newPage();
    await page.goto(p.path);
    await expect(page).toHaveURL(new RegExp(`${p.path}(/|$)`), { timeout: 15_000 });
    // Wait for table or page heading to render
    await expect(page.getByText(p.marker).first()).toBeVisible({ timeout: 15_000 });
    await ctx.close();
  });
}
