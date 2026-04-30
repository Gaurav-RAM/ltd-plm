// @ts-check
// Per-role UI gating matrix.
//
// For every protected route in the app, assert what each role sees:
//   - 'visit'   → page renders without a redirect
//   - 'redirect'→ ProtectedRoute (or backend) bounces user away
//
// Also asserts which sidebar entries are visible per role.
const { test, expect } = require('@playwright/test');
const ROLES = require('../roles');

// Map role.key → expected access for each path.
//   '/users'   → admin only (ProtectedRoute roles=['admin'])
//   '/vendor*' → vendor only (ProtectedRoute roles=['vendor'])
//   everything else → all logged-in users
const ROUTE_MATRIX = [
  { path: '/',          allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/styles',    allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/seasons',   allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/fabrics',   allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/trims',     allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/artworks',  allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/colors',    allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/mills',     allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/vendors',   allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/approvals', allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/import',    allow: ['admin', 'designer', 'merchandiser', 'production', 'viewer', 'vendor1', 'vendor2'] },
  { path: '/users',     allow: ['admin'] },
  { path: '/vendor',    allow: ['vendor1', 'vendor2'] },
];

for (const role of ROLES) {
  test.describe(`Role: ${role.name}`, () => {
    test.use({ storageState: `.auth/${role.key}.json` });

    for (const row of ROUTE_MATRIX) {
      const allowed = row.allow.includes(role.key);
      test(`${allowed ? 'CAN visit' : 'is REDIRECTED from'} ${row.path}`, async ({ page }) => {
        await page.goto(row.path);
        if (allowed) {
          await expect(page).toHaveURL(new RegExp(row.path === '/' ? '/$' : `${row.path}(/|$)`));
        } else {
          // Non-vendors hitting /vendor → bounce to /login (vendor-only protected)
          // Non-admins hitting /users → bounce to /
          await expect(page).not.toHaveURL(new RegExp(`${row.path}(/|$)`));
        }
      });
    }
  });
}

test.describe('Sidebar visibility per role', () => {
  for (const role of ROLES) {
    test(`${role.name} sees correct sidebar entries`, async ({ browser }) => {
      const ctx = await browser.newContext({ storageState: `.auth/${role.key}.json` });
      const page = await ctx.newPage();
      await page.goto('/');

      // Vendors land in the vendor portal layout (different sidebar).
      if (role.role === 'vendor') {
        // Vendor portal does not show 'Users' menu
        await expect(page.locator('text=Users')).toHaveCount(0);
      } else {
        // Common menu items
        for (const label of ['Dashboard', 'Styles', 'Seasons', 'Mills', 'Vendors', 'Approvals']) {
          await expect(page.locator(`text=${label}`).first()).toBeVisible();
        }
        // Users only visible to admin
        if (role.key === 'admin') {
          await expect(page.locator('text=Users').first()).toBeVisible();
        } else {
          await expect(page.locator('.ant-menu-item:has-text("Users")')).toHaveCount(0);
        }
      }
      await ctx.close();
    });
  }
});
