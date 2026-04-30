# LTD PLM — Static Audit Report

This report is the static, read-only baseline for the test-pass that follows. It covers every backend route, every UI page, the role/permission model, every state machine, and the security findings that became first-class regression tests.

> Sources of truth used: [server/server.js](../server/server.js), [server/middleware/](../server/middleware/), [server/routes/](../server/routes/), [server/controllers/](../server/controllers/), [server/models/](../server/models/), [server/utils/seedData.js](../server/utils/seedData.js), [client/src/App.jsx](../client/src/App.jsx), [client/src/context/AuthContext.jsx](../client/src/context/AuthContext.jsx), [client/src/utils/approvalRoles.js](../client/src/utils/approvalRoles.js).

---

## 1. Architecture overview

- **Backend**: Express 4 + Mongoose 8 + JWT (stateless). Single `app.listen` in [server/server.js](../server/server.js). No global error / 404 handler. Body limit 250 MB. CORS open (`cors()` default).
- **Frontend**: React 18 + Ant Design 5 + Vite. Vite proxies `/api` and `/uploads` to `localhost:5001` ([client/vite.config.js](../client/vite.config.js)).
- **Storage**: MongoDB (URI from repo-root `.env`). Optional S3 for uploads when `S3_BUCKET` is set ([server/middleware/upload.js](../server/middleware/upload.js)).
- **Auth**: JWT in `Authorization: Bearer <token>` or `?token=<jwt>` query string ([server/middleware/auth.js](../server/middleware/auth.js) lines 6–10). 7-day default expiry. Bcrypt rounds = 10.
- **Tests**: none in tree — neither `server/package.json` nor `client/package.json` has a `test` script; no Jest, Vitest, Playwright, Cypress, Supertest, or Testing Library. The first-party suite is added by Phases 3–4 of the plan.

---

## 2. Roles

Defined in [server/models/User.js](../server/models/User.js) lines 8–12.

| Role | Default route landing | Notes |
|---|---|---|
| `admin` | `/` | Full access. Only role allowed on `/users`. |
| `designer` | `/` | Has `canEdit()` in client. Approves `design_review`, `sample_review`. |
| `merchandiser` | `/` | Approves `final_approval`, `cost_review`. CRUDs seasons, vendors, colors. |
| `production` | `/` | Approves `production_review`, `sample_review`. Updates samples. |
| `viewer` | `/` | Read-only. `getPendingApprovals` returns `[]`. |
| `vendor` | `/` (BUG — should be `/vendor`) | Linked to a `Vendor` doc via `User.vendorId`. |

`canEdit()` in [client/src/context/AuthContext.jsx](../client/src/context/AuthContext.jsx) lines 48–50 = `admin || designer` only. `canApprove()` = `admin, designer, merchandiser, production`. These two helpers gate most write/approve UI.

---

## 3. Full route table

`P` = `protect` (JWT), `R(...)` = `roleCheck(...)`, `U` = file upload (`multer`).

### Auth — [server/routes/auth.js](../server/routes/auth.js)
| Method | Path | Mw | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | — | **Accepts `role` from body** (priv-esc bug, see §7). |
| POST | `/api/auth/login` | — | 401 on bad creds or inactive account. |
| GET  | `/api/auth/me` | P | Returns `req.user`. |

### Users — [server/routes/users.js](../server/routes/users.js)
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/users/mention-search` | P |
| GET  | `/api/users` | P, R(admin) |
| POST | `/api/users` | P, R(admin) |
| PUT  | `/api/users/:id` | P, R(admin) |
| DELETE | `/api/users/:id` | P, R(admin) |

### Styles — [server/routes/styles.js](../server/routes/styles.js)
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/styles/filters` | P |
| GET  | `/api/styles` | P |
| POST | `/api/styles` | P, R(admin, designer) |
| GET  | `/api/styles/:id` | P |
| PUT  | `/api/styles/:id` | P, R(admin, designer, merchandiser) |
| DELETE | `/api/styles/:id` | P, R(admin) |
| POST | `/api/styles/:id/images` | P, R(admin, designer), U |
| DELETE | `/api/styles/:id/images/:imageId` | P, R(admin, designer) |

### Tech pack (mounted on `/api/styles`) — [server/routes/techpack.js](../server/routes/techpack.js)
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/styles/:id/techpack` | P |
| GET  | `/api/styles/:id/summary-sheet` | P |
| GET  | `/api/styles/:id/spec-sheet` | P |
| POST | `/api/styles/:id/techpack/publish` | P, R(admin, designer, merchandiser, production) |
| GET  | `/api/styles/:id/techpack/versions` | P |
| GET  | `/api/styles/:id/techpack/versions/:version` | P |
| PUT  | `/api/styles/:id/techpack/versions/:version/revoke` | P, R(admin) |
| GET  | `/api/styles/:id/techpack/diff` | P |

### BOM, Spec, Samples, Comments
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/bom/:styleId` | P |
| PUT  | `/api/bom/:styleId` | P, R(admin, designer) |
| GET  | `/api/specifications/:styleId` | P |
| PUT  | `/api/specifications/:styleId` | P, R(admin, designer) |
| POST | `/api/specifications/:styleId/sketches` | P, R(admin, designer), U |
| DELETE | `/api/specifications/:styleId/sketches/:sketchId` | P, R(admin, designer) |
| GET  | `/api/samples` | P |
| POST | `/api/samples` | P, R(admin, designer, production, vendor) |
| GET  | `/api/samples/:id` | P |
| PUT  | `/api/samples/:id` | P, R(admin, designer, production) ← **vendor cannot update** |
| DELETE | `/api/samples/:id` | P, R(admin) |
| POST | `/api/samples/:id/images` | P, R(admin, designer, production, vendor), U |
| GET  | `/api/comments/fit/:styleId` | P |
| POST | `/api/comments/fit` | P |
| PUT  | `/api/comments/fit/:id/resolve` | P |
| GET  | `/api/comments/pp/:styleId` | P |
| POST | `/api/comments/pp` | P |
| PUT  | `/api/comments/pp/:id/resolve` | P |

### Approvals — [server/routes/approvals.js](../server/routes/approvals.js)

All `protect` only — role enforcement happens **inside** the controller via `WORKFLOW_CONFIG.stageRoles`.
| Method | Path |
|---|---|
| GET  | `/api/approvals/pending` |
| POST | `/api/approvals/bulk/approve` |
| POST | `/api/approvals/bulk/reject` (requires `comment`) |
| GET  | `/api/approvals/artwork/:artworkId` |
| POST | `/api/approvals/artwork/:artworkId/submit` |
| POST | `/api/approvals/artwork/:artworkId/approve` |
| POST | `/api/approvals/artwork/:artworkId/reject` |
| GET  | `/api/approvals/:styleId` |
| POST | `/api/approvals/:styleId/submit` |
| POST | `/api/approvals/:styleId/approve` |
| POST | `/api/approvals/:styleId/reject` |

### Libraries (Seasons, Colors, Fabrics, Trims, Artworks, Mills, Vendors, Allocations)

CRUD pattern (P + R as below). See route files for exact lines.

| Resource | List/Get | Create | Update | Delete |
|---|---|---|---|---|
| Seasons | P | R(admin, merchandiser) | R(admin, merchandiser) | R(admin) |
| Colors | P | R(admin, merchandiser) | R(admin, merchandiser) | R(admin) |
| Fabrics | P | R(admin, designer) | R(admin, designer) | R(admin) |
| Trims | P | R(admin, designer) | R(admin, designer) | R(admin) |
| Artworks | P (vendor list scoped in controller) | R(admin, designer, vendor) | R(admin, designer) | R(admin) |
| Mills | P | R(admin, designer) | R(admin, designer) | R(admin) |
| Vendors | P | R(admin, merchandiser) | R(admin, merchandiser) | R(admin) |
| Vendor Allocations | P | R(admin, merchandiser) | R(admin, merchandiser) | R(admin) |

Plus nested + image upload routes for fabrics/trims/artworks/mill-sources, and Season costing rollup endpoints (with xlsx + pdf exports — [server/routes/seasons.js](../server/routes/seasons.js) lines 13–14).

### Costing — [server/routes/costing.js](../server/routes/costing.js)
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/costing/:styleId` | P |
| GET  | `/api/costing/:styleId/compare` | P |
| GET  | `/api/costing/:styleId/compare/export.xlsx` | P |
| POST | `/api/costing/:styleId/generate` | P, R(admin, merchandiser) |
| POST | `/api/costing` | P, R(admin, merchandiser, vendor) |
| GET  | `/api/costing/scenario/:id` | P |
| PUT  | `/api/costing/scenario/:id` | P, R(admin, merchandiser, vendor) |
| GET  | `/api/costing/scenario/:id/breakdown` | P |
| GET  | `/api/costing/scenario/:id/export.xlsx` | P |
| GET  | `/api/costing/scenario/:id/export.pdf` | P |

### Notifications, Audit, Share, Import
| Method | Path | Mw |
|---|---|---|
| GET  | `/api/notifications` | P |
| POST | `/api/notifications/:id/read` | P |
| POST | `/api/notifications/read-all` | P |
| GET  | `/api/audit/:entityType/:entityId` | P |
| POST | `/api/share` | P |
| GET  | `/api/share/style/:styleId` | P |
| PUT  | `/api/share/:id/revoke` | P |
| GET  | `/api/share/:token/techpack` | **none** (public, token in URL) |
| GET  | `/api/import/template/:type` | P, R(admin, designer, merchandiser) |
| POST | `/api/import/{styles,fabrics,trims,artworks,seasons,colors,vendors,style-images}` | P, R(admin, designer, merchandiser) + U |

### Health
- `GET /api/health` — public — returns `{ status: 'ok' }`.

---

## 4. Role × action permission matrix (server-enforced)

Derived from `roleCheck` decorators on the routes above + `WORKFLOW_CONFIG.stageRoles`.

| Capability | admin | designer | merch | production | viewer | vendor |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Login / view own profile | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| User CRUD | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Style read | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Style create | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Style update | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Style delete | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Style image upload/delete | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| BOM update | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Spec update / sketches | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Tech pack publish (API) | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Tech pack revoke | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Approve `design_review` | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Approve `production_review` | ✓ | ✗ | ✗ | ✓ | ✗ | ✗ |
| Approve `final_approval` | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ |
| Approve `sample_review` | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ |
| Approve `cost_review` | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ |
| Submit style for approval | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (any `protect`) |
| Pending approvals visible | all stages | design+sample | final+cost | prod+sample | `[]` | `[]` |
| Sample create | ✓ | ✓ | ✗ | ✓ | ✗ | ✓ |
| Sample update | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ |
| Sample image upload | ✓ | ✓ | ✗ | ✓ | ✗ | ✓ |
| Sample delete | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Costing generate from BOM | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ |
| Costing scenario create/update | ✓ | ✗ | ✓ | ✗ | ✗ | ✓ |
| Costing exports | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Season CRUD | ✓ | ✗ | ✓ (delete = admin only) | ✗ | ✗ | ✗ |
| Color CRUD | ✓ | ✗ | ✓ (delete = admin only) | ✗ | ✗ | ✗ |
| Fabric/Trim/Mill CRUD | ✓ | ✓ (delete = admin only) | ✗ | ✗ | ✗ | ✗ |
| Artwork create | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ (forced to own vendor) |
| Artwork update | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Artwork file upload | ✓ | ✓ | ✗ | ✗ | ✗ | ✓ |
| Artwork delete | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Vendor CRUD | ✓ | ✗ | ✓ (delete = admin only) | ✗ | ✗ | ✗ |
| Vendor allocation CRUD | ✓ | ✗ | ✓ (delete = admin only) | ✗ | ✗ | ✗ |
| Bulk import | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Share link create/revoke | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (any `protect`) |
| Public shared tech pack | n/a — public token |

---

## 5. Client-side gating differences (where UI ≠ API)

Helpers: [client/src/context/AuthContext.jsx](../client/src/context/AuthContext.jsx) lines 48–50.
Stage map: [client/src/utils/approvalRoles.js](../client/src/utils/approvalRoles.js) lines 1–7.

- **`canEdit()` is admin+designer only.** Therefore the merchandiser UI **cannot** trigger style updates that the API allows.
- **Tech pack `Publish` button** at [client/src/components/TechPack/VersionsTab.jsx](../client/src/components/TechPack/VersionsTab.jsx) lines 46–47 is gated on `hasRole('admin','designer','merchandiser','production') && canEdit()` — so merchandiser and production never see the button even though the API permits them.
- **Vendor login lands on `/`** (internal app shell), not `/vendor` ([client/src/pages/LoginPage.jsx](../client/src/pages/LoginPage.jsx) lines 14–19). Only `/vendor/*` and `/users` are router-role-gated.
- **Sample update for vendor** is hidden by `canEdit()` UI gating + denied by API role check — consistent.
- **Approval `Submit`** is gated on `canEdit()` in `ApprovalTab` — vendors cannot submit artwork via UI even though `protect`-only API would allow it.

---

## 6. State machines

### Style — `Style.status` enum
`draft, design_review, production_review, final_approval, approved, rejected, cancelled` ([server/models/Style.js](../server/models/Style.js)).

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> design_review: submit (designer/admin)
  rejected --> design_review: resubmit
  design_review --> production_review: approve (designer/admin)
  production_review --> final_approval: approve (production/admin)
  final_approval --> approved: approve (merchandiser/admin)
  design_review --> rejected: reject
  production_review --> rejected: reject
  final_approval --> rejected: reject
  approved --> [*]
  cancelled --> [*]
```

**Bypass:** `PUT /api/styles/:id` allows admin/designer/merchandiser to write `status` directly without going through the approval workflow. See §7.

### Artwork — `Artwork.status`
`pending, design_review, final_approval, approved, rejected`.

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> design_review: submit
  rejected --> design_review: resubmit
  design_review --> final_approval: approve (designer/admin)
  final_approval --> approved: approve (merchandiser/admin)
  design_review --> rejected: reject
  final_approval --> rejected: reject
```

### Sample — `Sample.status`
`requested, submitted, in_review, approved, rejected`.

- Free transitions via `PUT` for admin/designer/production.
- One `fit` sample per style (partial unique index).
- Once a `fit` sample is `approved` or `rejected`, status is locked ([server/controllers/sampleController.js](../server/controllers/sampleController.js) lines 63–69).

### Costing — `CostingScenario.status`
`draft, submitted, selected, rejected`. Free transitions via `PUT`. No `Approval`-bound state sync (cost approval completion does **not** update scenario.status — see §7).

### Tech pack version — `TechPackVersion.status`
`active, superseded, revoked`. Compound unique on `(style, version)`. Publish creates a new active version; previous active becomes `superseded`. Admin can `revoke` a version.

---

## 7. Security findings (each becomes a regression test)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| **F1** | High | **Privilege escalation via `/api/auth/register`** — public route accepts `role` field; anyone can self-promote to `admin`. | [server/controllers/authController.js](../server/controllers/authController.js) L15 |
| **F2** | High | **Vendor scope not enforced** — `vendorScope` middleware exists but is wired into zero routes. Vendors can list every style/sample/costing record. | [server/middleware/vendorScope.js](../server/middleware/vendorScope.js) (not referenced in any route file) |
| **F3** | Med | **Artwork IDOR** — `GET /api/artworks/:id` does not re-check vendor ownership even though list does. Vendor1 can fetch Vendor2's artwork by id. | [server/controllers/artworkController.js](../server/controllers/artworkController.js) L34–45 |
| **F4** | Med | **Vendor login lands on internal AppLayout**, exposing the internal sidebar to a vendor user. | [client/src/pages/LoginPage.jsx](../client/src/pages/LoginPage.jsx) L14–19 |
| **F5** | Med | **State-machine bypass** — `PUT /api/styles/:id` allows admin/designer/merchandiser to set `status` directly to `approved` without going through Approval. | [server/controllers/styleController.js](../server/controllers/styleController.js) `updateStyle` |
| **F6** | Low | **No global error / 404 handler** in `server.js`. Stack traces could leak; unknown routes return 404 from Express but with no JSON shape. | [server/server.js](../server/server.js) |
| **F7** | Low | **CORS open** — `app.use(cors())` allows any origin. Combined with JWT in `Authorization` header this is acceptable but worth tightening for prod. | [server/server.js](../server/server.js) L11 |
| **F8** | Low | **`?token=` query auth** — JWT accepted via query string; risks logging. | [server/middleware/auth.js](../server/middleware/auth.js) L9–10 |
| **F9** | Low | **Sample/costing approval completion does not update entity status** — `approveOne` only syncs Style and Artwork. Approving a `cost_review` leaves `CostingScenario.status` untouched. | [server/controllers/approvalController.js](../server/controllers/approvalController.js) L188–201 |
| **F10** | Low | **Submit for approval has no `roleCheck`** — `viewer` and `vendor` can call `POST /api/approvals/:styleId/submit` and flip a draft into `design_review`. | [server/routes/approvals.js](../server/routes/approvals.js) (only `protect`) |
| **F11** | Low | **`getMe` returns the full Mongoose user doc** — no field allow-list. Acceptable today (User model strips password in `toJSON`) but brittle. | [server/controllers/authController.js](../server/controllers/authController.js) L38–40 |
| **F12** | Info | **Share-link `expiresAt` TTL** is correctly indexed (`expireAfterSeconds: 0`) but expired links currently return 404 in middleware — verify behaviour matches UX. | [server/models/ShareLink.js](../server/models/ShareLink.js) |

---

## 8. Seed data inventory (test fixtures)

7 users (one per role + 2 vendors). 5 seasons (SS25, AW25 archived; SS26 active; AW26, RES27 planning). 3 mills. 7 fabrics (one `pending`). 8 trims. 7 artworks (2 vendor-submitted). 16 colors. 3 vendors. 7 styles spanning every status:

| styleNo | status | use in tests |
|---|---|---|
| L10SS26-TSHRT-001 | approved | tech pack download, share link |
| L10SS26-DRESS-001 | design_review | designer approves stage 1 |
| L10SS26-SHORT-001 | draft | designer submits |
| L10SS26-HOODIE-001 | production_review | production approves stage 2 |
| L10AW26-JACK-001 | final_approval | merchandiser approves stage 3 |
| L10AW26-KNIT-001 | draft | empty BOM/spec; full lifecycle |
| L10SS26-BLAZE-001 | rejected | resubmit flow |

---

## 9. Test coverage map (what the suites in §10–11 will exercise)

The Jest API suite uses one data-driven `rbac.matrix.test.js` that cross-products **every route × every role** (see [server/__tests__/rbac.matrix.test.js](../server/__tests__/rbac.matrix.test.js) once written). Per-domain files cover state-machine happy/unhappy paths and the security findings F1–F12. Playwright covers UI-side gating, role redirects, and the `LoginPage` vendor-routing bug (F4).
