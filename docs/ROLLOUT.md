# Phased Rollout Operations

This repo ships a feature-flag switchboard so the full app stays in one
codebase but only the current phase's surface is visible to users.

- Source of truth: [`server/config/features.js`](../server/config/features.js)
- Client mirror: [`client/src/utils/featureFlags.js`](../client/src/utils/featureFlags.js)
- Plan: [`.cursor/plans/ltd-plm_phased_rollout_b2f9a37f.plan.md`](../.cursor/plans/ltd-plm_phased_rollout_b2f9a37f.plan.md)

## Flag behaviour

- Flags are read at process start from `FEATURE_*` env vars (see
  [`.env.example`](../.env.example)). Defaults are OFF so a fresh deploy
  lands on Phase 1's internal MVP.
- When OFF, the server `404`s the route and the client hides the nav
  entry / tab / button.
- Two flags have an **admin bypass**: `artworkLibrary` and
  `bulkImportPublic`. Admins can use these surfaces even when the flag
  is off — this keeps back-fill and migration paths open during Phase 1
  without exposing the features to designers / merchandisers.

## Phase matrix

| Flag                         | Phase 1 | Phase 2 | Phase 3 | Phase 4 |
| ---------------------------- | :-----: | :-----: | :-----: | :-----: |
| `FEATURE_SAMPLING`           |   off   |  **on** |   on    |   on    |
| `FEATURE_COMMENTS`           |   off   |  **on** |   on    |   on    |
| `FEATURE_ARTWORK_LIBRARY`    | admin   |  **on** |   on    |   on    |
| `FEATURE_BULK_IMPORT_PUBLIC` | admin   |  **on** |   on    |   on    |
| `FEATURE_COSTING`            |   off   |   off   |  **on** |   on    |
| `FEATURE_SEASON_COSTING`     |   off   |   off   |  **on** |   on    |
| `FEATURE_VENDORS`            |   off   |   off   |  **on** |   on    |
| `FEATURE_VENDOR_ALLOCATIONS` |   off   |   off   |  **on** |   on    |
| `FEATURE_VENDOR_PORTAL`      |   off   |   off   |  **on** |   on    |
| `FEATURE_PUBLIC_SHARE`       |   off   |   off   |   off   |  **on** |
| `FEATURE_LAB_DIP_QUEUE`      |   off   |   off   |   off   |  **on** |
| `FEATURE_REPORTING`          |   off   |   off   |   off   |  **on** |

## Per-phase deployment checklist

### Phase 1 — internal MVP (Weeks 2–4)

Env: leave all `FEATURE_*` flags unset (or all `=false`).

Pre-cutover:

- [x] F1 fix — register cannot self-promote
- [x] F5 fix — PUT /api/styles rejects status writes
- [x] F10 fix — only admin/designer can submit for approval
- [x] F6 — global 404/500 JSON handler
- [x] F7 — CORS allowlist from `CORS_ORIGINS`
- [x] Vendor login blocked until `FEATURE_VENDOR_PORTAL=true`
- [x] CI (`.github/workflows/ci.yml`) runs server jest suite on every PR

### Phase 2 — Sampling & collaboration (Weeks 5–8)

Set in your staging/prod env:

```
FEATURE_SAMPLING=true
FEATURE_COMMENTS=true
FEATURE_ARTWORK_LIBRARY=true
FEATURE_BULK_IMPORT_PUBLIC=true
```

Smoke checks after flag flip:

- `GET /api/features` returns `sampling:true, comments:true, artworkLibrary:true, bulkImportPublic:true`
- Style detail page shows Samples / Fit Comments / PP Comments tabs for
  designer + production roles
- Artwork Library appears in the sidebar Libraries group for
  non-admin roles

### Phase 3 — Commercial & Vendor Portal (Weeks 9–12)

Vendor-scope security (F2/F3/F4/F8/F11) has been landed in the codebase:

- F2 — `server/middleware/vendorScope.js` is wired into `/api/styles`,
  `/api/samples`, `/api/costing`, `/api/artworks`, and
  `/api/vendor-allocations`. Controllers filter list queries and
  return 404 on cross-vendor GET-by-id.
- F3 — `getArtwork` rejects cross-vendor reads (returns 404).
- F4 — the login page routes `vendor` role users to `/vendor`.
- F8 — JWTs from `?token=` are rejected everywhere except the
  tech-pack / summary-sheet / spec-sheet PDF streams that have to
  work via `window.open`.
- F11 — `GET /api/auth/me` allow-lists exactly the fields the client
  needs (no password hash, no `__v`).

Then set:

```
FEATURE_COSTING=true
FEATURE_SEASON_COSTING=true
FEATURE_VENDORS=true
FEATURE_VENDOR_ALLOCATIONS=true
FEATURE_VENDOR_PORTAL=true
```

`FEATURE_VENDOR_PORTAL=true` also unblocks vendor login at `/api/auth/login`.

Smoke checks after flag flip:

- `GET /api/features` returns
  `vendors:true, vendorAllocations:true, costing:true,
  seasonCostingRollup:true, vendorPortal:true`
- Vendor login lands on `/vendor` and sees only allocated styles / samples
  / costing scenarios / artworks
- `GET /api/styles`, `/api/samples`, `/api/costing/:styleId`,
  `/api/artworks` as a vendor never leak other vendors' data
  (covered by `server/__tests__/security.test.js` F2/F3 suite)
- `?token=` on `/api/styles`, `/api/auth/me`, etc. returns 401
- `?token=` on `/api/styles/:id/techpack` still streams the PDF

### Phase 4 — External collaboration & scale (Weeks 13–16)

```
FEATURE_PUBLIC_SHARE=true
FEATURE_LAB_DIP_QUEUE=true
FEATURE_REPORTING=true
```

What each flag unlocks:

- `FEATURE_PUBLIC_SHARE` — `/api/share/*` (including the
  unauthenticated `/api/share/:token/techpack` endpoint) and the
  "Share tech pack" modal on `StyleDetailPage` → Versions tab. The
  modal offers a 1–90 day expiry picker, clipboard copy, and revoke.
- `FEATURE_LAB_DIP_QUEUE` — `/api/lab-dip/queue` and the "Lab Dips"
  sidebar entry. Flattens `Style.colours[]` across the catalogue,
  sortable by status. Vendor-scope safe (vendor users only see
  lab-dips on styles allocated to them).
- `FEATURE_REPORTING` — `/api/reporting/*` (approval SLA, sample
  rounds, costing variance) and the "Reporting" sidebar entry.
  Internal-only (vendor role is blocked at the route).

Hardening landed in Phase 4:

- Rate limiting on `/api/auth/register` and `/api/auth/login`
  (`express-rate-limit`, 20 attempts / 15 min, disabled in test env).
- Full RBAC regression suite: `server/__tests__/rbac.matrix.test.js`
  exercises every route × every role. Add new rows whenever a new
  route ships.

Smoke checks after flag flip:

- `GET /api/features` returns
  `publicShare:true, labDipQueue:true, reporting:true`
- Tech pack Versions tab shows a "Share" button per version that
  opens the expiry + revoke modal
- `GET /api/share/:token/techpack` streams the published PDF
  unauthenticated; revoking the link makes it 404
- Lab Dips page lists pending colour lab-dips with a status filter
- Reporting page renders approval SLA stats, sample-round stats,
  and costing variance rows
