# LTD PLM — User Guide

A practical, demo-ready manual for the LTD Product Lifecycle Management system. This document is written for end users and presenters: every screen is explained, every role has a guided demo script, and every value you might need to type during a live demo is provided in a copy-paste block.

For the QA test catalogue (TC-1.1 through TC-42.5) see [TESTING_GUIDE.md](TESTING_GUIDE.md). For setup and deployment notes see [README.md](README.md).

---

## Table of Contents

1. [Welcome & Quick Start](#1-welcome--quick-start)
2. [Roles at a Glance](#2-roles-at-a-glance)
3. [Navigation & Layout](#3-navigation--layout)
4. [Feature Reference](#4-feature-reference)
5. [Per-Role Demo Scripts](#5-per-role-demo-scripts)
6. [Suggested 30-Minute End-to-End Demo](#6-suggested-30-minute-end-to-end-demo)
7. [Appendix A — Seeded Test Data Reference](#appendix-a--seeded-test-data-reference)
8. [Appendix B — Ready-to-Paste Demo Inputs](#appendix-b--ready-to-paste-demo-inputs)
9. [Appendix C — Per-Role Permission Quick Reference](#appendix-c--per-role-permission-quick-reference)
10. [Appendix D — Troubleshooting & Demo Tips](#appendix-d--troubleshooting--demo-tips)

---

## 1. Welcome & Quick Start

### What is LTD PLM?

LTD PLM is a web application that manages the full lifecycle of a garment style — from initial design and Bill of Materials (BOM) to specification grading, sampling, vendor costing, multi-stage approval, and a published, versioned tech pack. It is built for an apparel team made up of designers, merchandisers, production, and external manufacturing vendors.

### Prerequisites

- Node.js 18+
- MongoDB running locally (or a cloud `MONGODB_URI` set in `.env`)
- Both the server and client running locally

### Start the app

```bash
cd server && npm install && npm run dev          # backend on http://localhost:5001
cd client && npm install && npm run dev          # frontend on http://localhost:3000
```

### Load demo data

```bash
cd server && npm run seed
```

This populates the database with 7 users, 5 seasons, 3 mills, 7 fabrics, 8 trims, 7 artworks, 16 colors, 3 vendors, 7 styles in different lifecycle stages, full BOMs, specs, samples, comments, and costings. The seed script is idempotent — re-running it is safe and will not duplicate data.

### Default Admin Login

- Email: `admin@ltdplm.com`
- Password: `admin123`

### App URLs

| URL | Purpose |
|---|---|
| `http://localhost:3000/login` | Login page |
| `http://localhost:3000/` | Dashboard (after login) |
| `http://localhost:3000/styles` | Style list |
| `http://localhost:3000/vendor` | Vendor portal (vendors only) |
| `http://localhost:5001/api/health` | Backend health check |

---

## 2. Roles at a Glance

The seed script creates seven users — one for each role in the system. Use these accounts for every demo scenario in this guide.

| User | Email | Password | Role | Persona |
|---|---|---|---|---|
| Admin User | `admin@ltdplm.com` | `admin123` | Admin | Full access. Can do anything in the system, including creating users and approving at any stage. |
| Katy Beeson | `designer@ltdplm.com` | `designer123` | Designer | Owns the creative side. Creates styles, builds BOMs, sets specs, uploads sketches, and submits styles for design review. |
| Sarah Mitchell | `merch@ltdplm.com` | `merch123` | Merchandiser | Owns commercial sign-off. Manages vendors and seasons, builds costing scenarios, and approves at the final approval stage. |
| James Taylor | `production@ltdplm.com` | `production123` | Production | Owns manufacturability. Reviews BOM feasibility, manages sample tracking, and approves at the production review stage. |
| Alex Viewer | `viewer@ltdplm.com` | `viewer123` | Viewer | Read-only. Can browse everything but cannot edit, create, or approve. Good for execs, marketing, or auditors. |
| Chen Wei (Goldtex) | `vendor1@ltdplm.com` | `vendor123` | Vendor | External factory user. Sees only allocated styles. Submits samples and cost quotes via the vendor portal. |
| Anya Sharma (Pacific) | `vendor2@ltdplm.com` | `vendor123` | Vendor | Second external vendor. Useful for showing competing quotes side-by-side with Goldtex. |

> Tip for live demos: open one browser window per role (use Chrome incognito + Firefox + Safari, or Chrome profiles) so you can hop between roles without logging in and out.

---

## 3. Navigation & Layout

### Sidebar (internal users)

After login, internal users land on the Dashboard with a left sidebar:

- **Dashboard** — home page with stats and queues
- **Styles** — the heart of the app
- **Approvals** — cross-style approval queue with bulk actions
- **Lab Dip Queue** — colour development tracker
- **Reporting** — operational reports
- **Seasons** — season and collection management
- **Fabrics / Trims / Artworks / Colors / Mills** — material libraries
- **Vendors** — vendor master and allocations
- **Import Data** — bulk Excel import
- **Users** — admin only

### Top bar

- App name on the left
- Notification bell (unread count badge) — opens recent mentions, replies, and approval activity
- User menu on the right — shows your name and role, with a Logout option

### Sidebar visibility per role

| Menu item | Admin | Designer | Merch | Production | Viewer | Vendor |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Dashboard | yes | yes | yes | yes | yes | (vendor portal only) |
| Styles | yes | yes | yes | yes | yes | — |
| Seasons | yes | yes | yes | yes | yes | — |
| Fabrics / Trims / Artworks / Colors / Mills | yes | yes | yes | yes | yes | — |
| Vendors | yes | yes | yes | yes | yes | — |
| Approvals | yes | yes | yes | yes | yes (empty list) | — |
| Import Data | yes | yes | yes | yes | yes | — |
| Users | yes | — | — | — | — | — |
| Vendor Portal (Dashboard, Styles, Artworks, Samples, Cost Quotes) | — | — | — | — | — | yes |

### Vendor portal (external users)

Vendors get a separate, simplified UI under `/vendor`:

- **Dashboard** — number of seasons allocated, styles assigned, active allocations
- **Styles** — only styles allocated to this vendor's company
- **Samples** — submit and track samples for allocated styles
- **Cost Quotes** — submit costing scenarios
- **Artworks** — upload vendor-supplied prints/embroideries

---

## 4. Feature Reference

Each subsection follows the same pattern: **Purpose → Who can use it → How to read the screen → Common actions → Gotchas.**

### 4.1 Dashboard

- **Purpose** — At-a-glance health of the line.
- **Who** — All internal roles. Vendors see the vendor dashboard instead.
- **Tabs**:
  - **Overview** — totals (Total Styles, Approved, Drafts, In Review) and a "Recently Updated Styles" table.
  - **Season Overview** — active and planning seasons with start/end dates and counts. Archived seasons are hidden.
  - **Sample Tracker** — Total / Approved / Rejected / In Progress counts plus an approval-rate progress bar.
  - **Pending Approvals** — visible only when you have items in your queue. Filtered by stage permissions for your role.
- **Common actions** — click any style row to jump straight to its detail page; click an approval item to open the Approval tab.
- **Gotcha** — the Pending Approvals tab disappears for the Viewer role because viewers cannot approve.

### 4.2 Styles List (`/styles`)

- **Purpose** — central catalogue of every style across every season.
- **Who** — all internal roles can view. Designer can create. Admin can delete. Vendor sees only allocated styles via the vendor portal.
- **How to read it** — table with Style No, Description, Category, Season, Status (colour-coded tag), updated date.
- **Status tag colours**: `draft` = grey, `design_review` = blue, `production_review` = orange, `final_approval` = purple, `approved` = green, `rejected` = red, `cancelled` = dark grey.
- **Common actions** — filter by status / category / season, search by keyword, click "New Style" (Designer/Admin), click a row to open detail.
- **Gotcha** — once a style is past `draft` (or back to `rejected`), it becomes read-only on the General tab.

### 4.3 Style Detail Page

The most-used screen in the app. Tabs across the top: **General · Colors · BOM · Specification · Samples · Fit Comments · PP Comments · Costing · Approval · Tech Pack · History.**

#### General
- Brand, label, design number, category/subcategory/type, gender, department, season, collection, designer name, size scale, sizes, sell/retail price, cost centre, tariff code, status.
- Image upload area for line drawings and concept shots. One image can be set as primary.
- Editable in `draft` and `rejected`. Read-only otherwise.

#### Colors
- Per-style colorways with name, hex swatch, Pantone reference, and lab-dip status (`pending`, `submitted`, `approved`).
- Add/remove colourways and update lab-dip status inline.

#### BOM
- Six sections: **Fabric, Trim, Labels, Branding, Packaging, Make.**
- Each line item: item number, description, optional reference to a Fabric / Trim / Artwork in the library, placement, qty, unit, and a per-colorway value column for every colour on the style.
- A **Make Notes** panel below for free-text construction notes.

#### Specification
- POMs (points of measure) with description, plus/minus tolerance, and a value for every size in the size scale.
- A sketch upload panel for technical drawings labelled per POM area.

#### Samples
- Table of samples for the style: type (`fit`, `size_set`, `pp`, `top`, `gold_seal`), round, vendor, status, received and reviewed dates, notes.
- Click a row to open a sample detail with image uploads.

#### Fit Comments
- Comments tied to a sample round, with `commentType` (fit, construction, grading, pattern), area (e.g. Shoulder, Hem), and resolution status.

#### PP Comments
- Pre-Production comments tied to a specific colourway, with type (color_match, fabric, trim, construction) and component.

#### Costing
- Multiple scenarios per style, one per vendor or revision. Each scenario has line items grouped by BOM section, each item can have multiple options (e.g. YKK vs SBS zip), labor cost, overhead %, freight, duty %, and computed FOB / Landed / Margin totals.
- Side-by-side compare and XLSX/PDF export.

#### Approval
- Current stage indicator (`design_review` → `production_review` → `final_approval` → `completed`).
- History timeline showing every submission, approval, and rejection with comments and dates.
- Submit / Approve / Reject buttons appear only for the right role at the current stage.

#### Tech Pack
- Publish a versioned, immutable snapshot. Lists all versions with status (`active`, `superseded`, `revoked`) and a download URL per version.
- Force-publish an identical snapshot if needed; revoke is admin-only.
- Diff endpoint compares any two versions.

#### History
- Audit trail: who changed what, when, with old/new values for every tracked field.

### 4.4 Material Libraries

Five library screens that share the same shape: list, detail, create, edit, delete.

- **Fabrics** (`/fabrics`) — name, construction (Knit/Woven/Non-Woven), fibre content, weight (gsm), yarn count, finish, stretch %, width, primary mill, supplier, price, MOQ, MCQ, lead time, quality rating, status, colourways, test results (Shrinkage, Colour Fastness, Pilling), tags.
- **Trims** (`/trims`) — type (Thread/Zipper/Button/Elastic/Snap/Label/Other), material, size, finish, supplier, status, colourways.
- **Artworks** (`/artworks`) — type (Label/Hangtag/Print/Embroidery/Packaging), dimensions, placement, colours, file uploads, season/collection, status with its own approval workflow (vendor-submitted artworks supported).
- **Colors** (`/colors`) — global colour master with code, name, hex, Pantone reference, category, status.
- **Mills** (`/mills`) — fabric mills/suppliers with capabilities, certifications, rating, status, and a nested "Mill Sources" tab on each fabric for alternate suppliers.

### 4.5 Seasons (`/seasons`)

- List of seasons with code (e.g. `SS26`), name, year, type (SS / AW / Resort / Pre-Fall), status (`planning` / `active` / `archived`), start/end dates, and a list of collections (Mainline, Diffusion, Premium, Collab, Active, Resort, etc.).
- Click a season to open detail — including a **Costing Rollup** tab that aggregates every costing scenario for that season into one filterable table with XLSX and PDF export.

### 4.6 Vendors (`/vendors`)

- Vendor master: code, company, contact, address, capabilities (Knit, Woven, Cut & Sew, Print, Embroidery, Dyeing), certifications, payment terms, lead time, rating, status, optional linked portal user.
- **Vendor Allocations** — assignments of a vendor to a season + collection, with the list of allocated style IDs and a status (`proposed`, `confirmed`).

### 4.7 Approvals (`/approvals`)

- Cross-style queue of every pending approval the current user can act on.
- Row-level checkboxes for **bulk approve** and **bulk reject** (rejection requires a comment).
- Rows you cannot act on are visible but the checkbox is disabled.

### 4.8 Lab Dip Queue (`/lab-dips`)

- Cross-style table of every colourway with its lab-dip status (`pending`, `submitted`, `approved`). Lets the team push lab dips through development without opening each style individually.

### 4.9 Reporting (`/reports`)

- Operational reports: styles by season/status, samples by status, costing margin distribution, approval cycle times.

### 4.10 Bulk Import (`/import`)

- Download an Excel template per entity (`styles`, `fabrics`, `trims`, `artworks`, `seasons`, `colors`, `vendors`).
- Upload a filled template, see a parsed preview with duplicate detection, then commit.
- Style images can be bulk-uploaded as a ZIP of files named `STYLENO_1.jpg`, `STYLENO_2.png` etc.
- Restricted to Admin, Designer, and Merchandiser.

### 4.11 User Management (`/users`)

- Admin only. List, create, edit, deactivate, and delete users. Editing role takes effect on next login.

### 4.12 Vendor Portal (`/vendor/...`)

- **Dashboard** — Seasons Allocated, Total Styles Assigned, Active Allocations, Current Allocations table.
- **Styles** — only the styles in your vendor's allocations.
- **Samples** — submit and track samples for those styles.
- **Cost Quotes** — submit costing scenarios for those styles.
- **Artworks** — upload prints/embroideries you have developed; they enter the artwork approval workflow.

---

## 5. Per-Role Demo Scripts

Each script is a 10–15 minute walkthrough optimized for a live audience. Inputs to type are in copy-paste blocks. Login swaps are flagged inline.

### 5.1 Admin Demo (15 min)

Goal: show the full lifecycle of a garment from draft to approved, plus admin-only features (users, audit, tech pack revoke).

**Login** → `admin@ltdplm.com` / `admin123`

1. **Dashboard tour** (1 min)
   - Show the four KPI tiles (Total Styles 7, Approved 1, Drafts 2, In Review 4).
   - Click the **Pending Approvals** tab — show the cross-stage queue (Dress at design_review, Hoodie at production_review, Jacket at final_approval, Tee cost_review, Tee sample_review).
   - Click the **Season Overview** tab — point out SS26 active, AW26 planning, RES27 planning, archived seasons hidden.
   - Click the **Sample Tracker** tab — show approval rate progress bar.
2. **Styles list** (1 min)
   - Navigate to `/styles`. Show colour-coded status tags.
   - Filter by status `draft` (2 styles), then by category `Tops` (2 styles), then clear filters.
3. **Open the Classic Crew Tee** (`L10SS26-TSHRT-001`, approved) — full tab tour (4 min)
   - **General**: brand, season, sizes XS–XXL, sell £25 / retail £45.
   - **Colors**: 4 colourways (White, Black, Navy approved; Sage Green submitted).
   - **BOM**: 6 sections, 11 items. Open the Fabric section — show the live link to `FAB-KNT-001 Single Jersey 160gsm` and the per-colorway value column.
   - **Specification**: 7 POMs (Chest, Body Length, Sleeve, Across Shoulder, Armhole, Neck Opening, Hem Width) graded across 6 sizes with ±tolerances.
   - **Samples**: 4 samples — Fit R1 approved, Fit R2 approved, Size Set R1 in_review, PP R1 requested.
   - **Fit Comments**: 6 comments across 2 rounds, mix of resolved and open (Shoulder, Hem, Body Length, Grade Rule).
   - **PP Comments**: 4 colour-tagged comments — point out the open Navy colour-match issue.
   - **Costing**: two competing quotes — Goldtex (FOB $9.93, Landed $12.50, Margin 50%) vs Pacific (FOB $8.84, Landed $11.70, Margin 53.2%).
   - **Approval**: full history through all 3 stages, currently `completed`.
   - **History**: audit log with user, timestamp, field changes.
4. **Tech Pack PDF** (1 min)
   - Click "Download Tech Pack" — a PDF opens with style header, swatches, BOM, spec grid, comments summary.
   - Open the **Tech Pack** tab — show the version list. (Use the demo input below to publish a new version.)
   ```text
   Publish comment: Initial production tech pack for SS26 launch
   ```
5. **Audit trail** (1 min)
   - Open Chino Short, change the description, save, then open the **History** tab and show the new audit entry with old/new values.
6. **User Management** (1 min)
   - Navigate to `/users`. Show 7 users. Click "Add User" and walk the form (do not save unless you want a demo user).
   ```text
   Name:     Demo Buyer
   Email:    demo.buyer@ltdplm.com
   Password: buyer123
   Role:     viewer
   ```
7. **Tech Pack revoke (admin-only power)** (1 min)
   - Open the Tee → Tech Pack tab. Show the "Revoke" button next to a published version. Click and confirm; the status flips to `revoked`. Mention that no other role sees this button.
8. **Wrap up** — log out and explain that every other role you are about to demo has a strictly narrower view of the same data.

### 5.2 Designer Demo (12 min)

Goal: show the creative workflow — building a style from a draft, materials, BOM, spec, sketches, then submitting for approval.

**Login** → `designer@ltdplm.com` / `designer123`

1. **Dashboard** (1 min)
   - Show the **Pending Approvals** tab — Designer only sees `design_review` and `sample_review` items (Dress, Tee sample). Note the absence of `production_review` or `final_approval` rows.
2. **Open Chino Short** (`L10SS26-SHORT-001`, draft) — live editing (5 min)
   - **General tab**: change the description to "Chino Short — SS26 Diffusion".
     ```text
     Description: Chino Short — SS26 Diffusion
     ```
   - **Colors tab**: add a new colourway.
     ```text
     Name:     Rust
     Hex:      #B7410E
     Pantone:  18-1345 TCX
     ```
   - **BOM tab**: open the Trim section, click "Add Item", select trim `TRM-BTN-001 Corozo 4-Hole Button`.
     ```text
     Description: Spare Replacement Button
     Placement:   Inside left pocket
     Qty:         1
     Unit:        pcs
     Colorway value (all): Natural
     ```
   - **Specification tab**: add a POM.
     ```text
     Name:        Knee Width
     Description: Flat across at mid-thigh
     Tolerance +: 0.5
     Tolerance -: 0.5
     Values:      28 / 29.5 / 31 / 32.5 / 34 / 35.5  (sizes 28–38)
     ```
   - **Specification tab**: upload any image as a sketch and label it "Front technical drawing".
3. **Submit for approval** (2 min)
   - Open the **Approval** tab. Click "Submit for Approval".
     ```text
     Comment: Ready for design review — please confirm waistband elastic length and back pocket position
     ```
   - The status changes to `design_review`. The General tab becomes read-only. The style now appears in the Designer (and Admin) Pending Approvals queue.
4. **Approve at design_review** (2 min, optional — designers can approve their own design_review)
   - Open the Floral Midi Dress (`L10SS26-DRESS-001`, design_review) → Approval tab → Approve.
     ```text
     Comment: Print colourways confirmed. Move to production review.
     ```
   - Status moves to `production_review`. It now appears in James (Production) and Admin queues.
5. **Material library quick look** (1 min)
   - Open `/fabrics` → click `FAB-KNT-001 Single Jersey 160gsm`. Show 4 colourways, 3 passing test results, status approved.
6. **Lab Dip Queue** (1 min)
   - Navigate to `/lab-dips`. Show the cross-style queue — point out the Tee Sage Green submitted dip and the Blazer Sand submitted dip.

### 5.3 Merchandiser Demo (12 min)

Goal: show commercial sign-off — final approval, vendor management, season costing rollup, and creating a new costing scenario.

**Login** → `merch@ltdplm.com` / `merch123`

1. **Dashboard** (1 min)
   - **Pending Approvals** tab shows only `final_approval` and `cost_review` items: Quilted Puffer Jacket (style) and Classic Crew Tee (costing).
2. **Final approval of the Jacket** (3 min)
   - Open `L10AW26-JACK-001 Quilted Puffer Jacket` (final_approval) → Approval tab.
   - Walk the history timeline: submitted (Mar 1), design_review approved (Mar 3), production_review approved (Mar 7).
   - Click **Approve**.
     ```text
     Comment: Pricing approved at FOB $28. Margin target met. Greenlight production.
     ```
   - The style flips to `approved`. Approval current stage = `completed`. Style is now read-only.
3. **Costing comparison on the Tee** (3 min)
   - Open `L10SS26-TSHRT-001 Classic Crew Tee` → Costing tab.
   - Show the two competing quotes side-by-side:
     - Goldtex: Labor $2.50, Overhead 8%, Freight $0.80, Duty 12%, FOB $9.93, Landed $12.50, Margin 50%
     - Pacific: Labor $2.20, Overhead 10%, Freight $1.10, Duty 12%, FOB $8.84, Landed $11.70, Margin 53.2%
   - Talking point: Pacific is 11% cheaper FOB but Goldtex has lower MOQ (500 vs 1000) and shorter lead time (45 vs 50 days).
   - Click **Export XLSX** on the compare view to show the side-by-side workbook.
4. **Create a new costing scenario** (2 min)
   - Open Chino Short → Costing tab → "Add Scenario" or "Generate from BOM".
     ```text
     Vendor:        Goldtex Garments Ltd
     Labor cost:    2.30
     Overhead %:    8
     Freight cost:  0.95
     Duty %:        12
     Notes:         Initial Goldtex quote for Diffusion line short. Pending button finish confirmation.
     ```
5. **Season Costing Rollup** (2 min)
   - Navigate to `/seasons` → click SS26 → Costing tab (or visit `/seasons/{ss26-id}/costing`).
   - Show the rollup table — every scenario across the season in one view, with filters for vendor / status / margin.
   - Click **Export XLSX** and **Export PDF** to demo the season-level outputs.
6. **Vendors and allocations** (1 min)
   - Open `/vendors`. Show 3 vendors (Goldtex, Pacific, EuroStitch) with capabilities and ratings.
   - Open Goldtex. Show its 3 active allocations (SS26 Mainline, SS26 Collab, AW26 Premium).
   - Optionally create a new allocation for AW26 Active.
     ```text
     Vendor:     Pacific Apparel Co
     Season:     AW26
     Collection: Active
     Status:     proposed
     ```

### 5.4 Production Demo (10 min)

Goal: show manufacturability sign-off, sample tracking, and fit comment workflow.

**Login** → `production@ltdplm.com` / `production123`

1. **Dashboard** (1 min)
   - Pending Approvals shows only `production_review` and `sample_review`: Hoodie (style) and Tee (sample).
2. **Approve the Hoodie at production_review** (2 min)
   - Open `L10SS26-HOODIE-001 Relaxed Hoodie` (production_review) → BOM tab. Walk through the 6 sections, especially the fabric (French Terry 280gsm + Rib 1×1 200gsm) and Make notes (kangaroo pocket, brushed inside).
   - Open the Approval tab → Approve.
     ```text
     Comment: BOM verified. French Terry sourcing confirmed with Goldtex. Coverstitch and flatlock equipment available. Proceed to final approval.
     ```
   - Status moves to `final_approval`. Now appears in Sarah (Merchandiser)'s queue.
3. **Sample review for the Tee** (3 min)
   - Open `L10SS26-TSHRT-001 Classic Crew Tee` → Samples tab. Show the four samples:
     - Fit R1 — approved (Feb 15)
     - Fit R2 — approved (Mar 1)
     - Size Set R1 — in_review (received Mar 20)
     - PP R1 — requested
   - Open the Size Set sample, change status to `approved`.
     ```text
     Overall notes: Size set measurements within tolerance across all 6 sizes. Approved for PP.
     ```
4. **Fit comments** (2 min)
   - Open the Fit Comments tab on the Tee. Filter to round 1 — show 4 comments (Shoulder, Hem, Body Length, Grade Rule), 1 resolved, 3 open.
   - Click "Add Comment" on the open Size Set sample.
     ```text
     Type:    construction
     Area:    Hem
     Comment: Coverstitch tension on hem could be slightly tighter. Verify on PP sample.
     ```
   - Resolve the open Body Length comment to demo the resolution flow.
5. **Lab Dip Queue** (1 min)
   - Navigate to `/lab-dips`. Show the cross-style queue, especially the Tee Sage Green submitted dip awaiting approval.
6. **Read-only on commercial fields** (1 min, talking point)
   - Open the Tee → General tab. Point out that pricing fields are not editable for Production. Production owns make/feasibility, not commercials.

### 5.5 Viewer Demo (5 min)

Goal: show the read-only experience for execs, marketing, or auditors.

**Login** → `viewer@ltdplm.com` / `viewer123`

1. **Dashboard** (1 min)
   - Show that the Pending Approvals tab is **absent** (Viewer cannot approve anything).
   - All other tabs render normally.
2. **Styles list** (1 min)
   - Navigate to `/styles`. The list renders with full data, but the "New Style" button is hidden.
   - Open Classic Crew Tee. Walk the tabs — every field is disabled, no Save buttons, no Submit, no Approve, no edit/delete on BOM lines.
3. **Tech Pack download** (1 min)
   - On the Tee, click "Download Tech Pack" — the PDF still downloads. Read access is full; write access is zero.
4. **Approvals page** (1 min)
   - Navigate to `/approvals`. The page renders but the table is empty (no items the Viewer can act on).
5. **Restricted routes** (1 min)
   - Try `/users` — redirected away. Admin only.

### 5.6 Vendor Demo — Goldtex (10 min)

Goal: show how an external factory uses the vendor portal to track allocations, submit samples, and submit cost quotes.

**Login** → `vendor1@ltdplm.com` / `vendor123`

> Known gotcha: vendor login currently lands on the internal sidebar (`/`) instead of `/vendor`. Manually navigate to `/vendor` to start the demo. See [Appendix D](#appendix-d--troubleshooting--demo-tips).

1. **Vendor dashboard** (2 min)
   - At `/vendor`. Show the KPI tiles: Seasons Allocated 3, Total Styles Assigned (count), Active Allocations 2.
   - Allocations table shows: SS26 Mainline (confirmed), SS26 Collab (confirmed), AW26 Premium (proposed).
2. **Allocated styles** (2 min)
   - Click "My Styles" or `/vendor/styles`. Show only the styles allocated to Goldtex (Tee, Dress is Mainline so visible; Hoodie Collab; Jacket AW26 Premium). Other vendor's styles (Chino Short — Diffusion) are not visible.
   - Open the Tee. Vendors can see the published tech pack, BOM, spec, and approved colourways but cannot edit any fields.
3. **Submit a sample** (3 min)
   - Navigate to `/vendor/samples`. Click "Submit Sample".
     ```text
     Style:        L10SS26-TSHRT-001 Classic Crew Tee
     Sample Type:  pp
     Round:        1
     Notes:        PP sample submitted in White and Navy. Production fabric used. Tracking: DHL 1234567890.
     ```
   - Optionally upload an image. The sample appears in the team's Samples tab on the Tee with status `submitted`.
4. **Submit a cost quote** (2 min)
   - Navigate to `/vendor/costing`. Click "New Quote".
     ```text
     Style:        L10AW26-JACK-001 Quilted Puffer Jacket
     Labor cost:   8.50
     Overhead %:   10
     Freight cost: 2.00
     Duty %:       12
     Line items:
       Fabric  — Outer Shell Nylon Ripstop  — $5.50/m
       Fabric  — Lining Poly Taffeta        — $1.80/m
       Fabric  — Wadding (Recycled Poly)    — $2.20/m
       Trim    — YKK Vislon Zip #5          — $1.50/pc
       (alt option: SBS Generic              — $0.85/pc)
     Notes:        Initial quote based on AW26 BOM. Down-proof stitching included in labor.
     ```
   - On submit, the scenario appears in the Tee/Jacket Costing tab on the internal side with status `submitted`.
5. **Vendor cannot access internal pages** (1 min, talking point)
   - Try to navigate to `/users`, `/seasons`, `/fabrics` — access is denied or redirected.

### 5.7 Cross-Role Rejection & Resubmit Demo (5 min)

Goal: show the rejection feedback loop end-to-end.

**Login** → `designer@ltdplm.com` / `designer123`

1. **Open the rejected Blazer** (2 min)
   - Open `L10SS26-BLAZE-001 Linen Blend Blazer` (status: `rejected`) → Approval tab.
   - Show the rejection comment in the history: "Pattern proportions need revision. Shoulder line too structured for the relaxed aesthetic. Lapel width should be narrower. Please revise and resubmit."
2. **Edit the style** (1 min)
   - The General tab is editable again because rejected styles are unlocked. Update the description.
     ```text
     Description: Linen Blend Blazer — Relaxed Fit (revised lapel and shoulder)
     ```
3. **Resubmit** (1 min)
   - Approval tab → "Submit for Approval".
     ```text
     Comment: Revisions complete. Lapel narrowed from 8cm to 6cm. Shoulder reduced 1.5cm. Ready for re-review.
     ```
   - Status changes back to `design_review`. Previous rejection history is preserved — auditors can see the full back-and-forth.
4. **Switch role and approve** (1 min)
   - **Login** as Admin → open the Blazer → Approve at design_review with comment "Revisions look good. Proceeding."

---

## 6. Suggested 30-Minute End-to-End Demo

A curated path that strings the role demos into a single high-impact session. Open separate browser windows for each role to avoid logout time.

| Time | Role | Action | Talking Point |
|---|---|---|---|
| 00:00 | Admin | Dashboard tour | "Here is the bird's-eye view across all 7 styles, 4 of which are mid-review." |
| 02:00 | Admin | Open Tee, walk all 11 tabs | "This is what a fully-approved garment looks like — every artefact in one place." |
| 09:00 | Admin | Download Tech Pack PDF | "One click, every spec, ready for the factory." |
| 10:00 | Designer | Open Chino Short (draft), add a colour, BOM line, POM | "The designer never leaves their style — colours, materials, and spec live together." |
| 14:00 | Designer | Submit for approval | "Submit moves the style into review and locks it." |
| 15:00 | Production | Pending Approvals → approve Hoodie | "Production owns BOM feasibility and is the second gate." |
| 17:00 | Merchandiser | Pending Approvals → approve Jacket | "Merchandising owns commercials and is the final gate." |
| 18:00 | Merchandiser | Tee Costing — show two-vendor compare | "Side-by-side quotes, click to export XLSX or PDF." |
| 20:00 | Merchandiser | Season Costing Rollup for SS26 | "Margin distribution across the whole season in one screen." |
| 22:00 | Vendor (Goldtex) | Vendor portal dashboard, submit sample | "External vendors get a scoped portal — only their allocations." |
| 25:00 | Designer | Open rejected Blazer, edit, resubmit | "Rejections preserve full history for the audit trail." |
| 27:00 | Admin | History tab on the Tee | "Every change is captured — who, what, when, old value, new value." |
| 28:00 | Admin | Tech Pack version list, revoke | "Tech packs are versioned and immutable; admins can revoke if needed." |
| 30:00 | — | Q&A | — |

---

## Appendix A — Seeded Test Data Reference

All values below are populated by `cd server && npm run seed`. Source: [server/utils/seedData.js](server/utils/seedData.js).

### A.1 Logins

| Email | Password | Role | Persona |
|---|---|---|---|
| `admin@ltdplm.com` | `admin123` | admin | Full access |
| `designer@ltdplm.com` | `designer123` | designer | Katy Beeson — design lead |
| `merch@ltdplm.com` | `merch123` | merchandiser | Sarah Mitchell — merch lead |
| `production@ltdplm.com` | `production123` | production | James Taylor — production lead |
| `viewer@ltdplm.com` | `viewer123` | viewer | Alex Viewer — read-only |
| `vendor1@ltdplm.com` | `vendor123` | vendor | Chen Wei (Goldtex Garments Ltd) |
| `vendor2@ltdplm.com` | `vendor123` | vendor | Anya Sharma (Pacific Apparel Co) |

### A.2 Seasons

| Code | Name | Year | Type | Status | Collections |
|---|---|---|---|---|---|
| SS25 | Spring/Summer 2025 | 2025 | SS | archived | Mainline |
| AW25 | Autumn/Winter 2025 | 2025 | AW | archived | Mainline, Premium |
| SS26 | Spring/Summer 2026 | 2026 | SS | active | Mainline, Diffusion, Collab |
| AW26 | Autumn/Winter 2026 | 2026 | AW | planning | Mainline, Premium, Active |
| RES27 | Resort 2027 | 2027 | Resort | planning | Resort |

### A.3 Mills

| Code | Company | Country | Capabilities | Rating |
|---|---|---|---|---|
| MILL-001 | Goldtex Mills | China (Shanghai) | Knit, Woven, Non-Woven, Dyeing | 4 |
| MILL-002 | Pacific Textiles | India (Chennai) | Knit, Woven, Dyeing, Printing | 4 |
| MILL-003 | EuroWeave Srl | Italy (Como) | Woven, Printing | 5 |

### A.4 Fabrics

| ID | Name | Construction | Weight | Mill | Price | Status |
|---|---|---|---|---|---|---|
| FAB-KNT-001 | Single Jersey 160gsm | Knit | 160gsm | Goldtex | $2.80 | approved |
| FAB-KNT-002 | French Terry 280gsm | Knit | 280gsm | Pacific | $4.20 | approved |
| FAB-WVN-001 | Poplin 120gsm | Woven | 120gsm | Goldtex | $1.90 | approved |
| FAB-WVN-002 | Twill Chino 230gsm | Woven | 230gsm | Pacific | $3.50 | approved |
| FAB-KNT-003 | Rib 1×1 200gsm | Knit | 200gsm | Goldtex | $2.50 | approved |
| FAB-WVN-003 | Viscose Crepe 140gsm | Woven | 140gsm | Pacific | $3.20 | pending |
| FAB-NWN-001 | Recycled Poly Wadding 80gsm | Non-Woven | 80gsm | Goldtex | $2.20 | approved |

Plus 4 alternate Mill Sources (e.g. FAB-KNT-001 also offered by Pacific at $2.50 and EuroWeave at €3.80).

### A.5 Trims

| ID | Name | Type | Supplier |
|---|---|---|---|
| TRM-THR-001 | Core Sewing Thread | Thread | Coats Group |
| TRM-ZIP-001 | YKK Vislon Zip #5 | Zipper | YKK Europe |
| TRM-BTN-001 | Corozo 4-Hole Button | Button | B&F Fasteners |
| TRM-ELA-001 | Woven Waist Elastic | Elastic | Trim Solutions Ltd |
| TRM-SNP-001 | Snap Button 15mm | Snap | B&F Fasteners |
| TRM-LBL-001 | Woven Main Label | Label | Label King |
| TRM-LBL-002 | Printed Care Label | Label | Label King |
| TRM-LBL-003 | Size Tab | Label | Label King |

### A.6 Artworks

| ID | Name | Type | Status | Notes |
|---|---|---|---|---|
| ART-LBL-001 | LTD Brand Label | Label | approved | Centre back neck |
| ART-HNG-001 | LTD Recycled Card Hangtag | Hangtag | approved | Side seam loop |
| ART-PRT-001 | Tropical Leaf AOP | Print | pending | All-over repeat 64cm |
| ART-EMB-001 | LTD Logo Embroidery | Embroidery | approved | 35×12mm left chest |
| ART-PKG-001 | Polybag + Header Card | Packaging | approved | Final pack |
| ART-PRT-002 | Abstract Geo Print | Print | pending (vendor: Goldtex) | Vendor-submitted |
| ART-EMB-002 | Floral Shoulder Embroidery | Embroidery | pending (vendor: Pacific) | Vendor-submitted |

### A.7 Colors (16)

White, Black, Navy, Sage Green, Blush Pink, Sky Blue, Stone, Olive, Heather Grey, Ecru, Dusty Rose, Forest Green, Cream, Camel, Sand, Ivory.

### A.8 Vendors

| Code | Company | Country | Capabilities | Lead Time | Rating | Portal User |
|---|---|---|---|---|---|---|
| VND-0001 | Goldtex Garments Ltd | China (Shanghai) | Knit, Cut & Sew, Print, Embroidery | 45d | 4 | vendor1 |
| VND-0002 | Pacific Apparel Co | India (Chennai) | Woven, Cut & Sew, Dyeing | 50d | 3 | vendor2 |
| VND-0003 | EuroStitch Srl | Italy (Milan) | Woven, Cut & Sew | 30d | 5 | (no portal user) |

### A.9 Vendor Allocations

| Vendor | Season | Collection | Status |
|---|---|---|---|
| Goldtex | SS26 | Mainline | confirmed |
| Pacific | SS26 | Diffusion | confirmed |
| Goldtex | SS26 | Collab | confirmed |
| Goldtex | AW26 | Premium | proposed |
| EuroStitch | AW26 | Mainline | proposed |

### A.10 Styles

| Style No | Description | Status | Season / Collection | Sizes | Sell / Retail | Demo Highlight |
|---|---|---|---|---|---|---|
| L10SS26-TSHRT-001 | Classic Crew Tee | approved | SS26 / Mainline | XS–XXL | £25 / £45 | Full lifecycle, tech pack, samples, costing comparison |
| L10SS26-DRESS-001 | Floral Midi Dress | design_review | SS26 / Mainline | 6–16 | £55 / £99 | Pending design approval, AOP print BOM |
| L10SS26-SHORT-001 | Chino Short | draft | SS26 / Diffusion | 28–38 | £35 / £59 | Live editing, submit for approval |
| L10SS26-HOODIE-001 | Relaxed Hoodie | production_review | SS26 / Collab | S–XL | £48 / £85 | Production team review |
| L10AW26-JACK-001 | Quilted Puffer Jacket | final_approval | AW26 / Premium | S–XXL | £85 / £149 | Merchandiser final sign-off |
| L10AW26-KNIT-001 | Cable Knit Jumper | draft | AW26 / Mainline | XS–XL | £60 / £110 | Empty BOM/spec for live demo entry |
| L10SS26-BLAZE-001 | Linen Blend Blazer | rejected | SS26 / Mainline | 6–16 | £70 / £125 | Rejection reason visible, resubmit flow |

### A.11 Samples (6 total)

| Style | Type | Round | Status | Vendor | Notes |
|---|---|---|---|---|---|
| Tee | fit | 1 | approved | Goldtex | Shoulder drop comments resolved |
| Tee | fit | 2 | approved | Goldtex | Corrections applied |
| Tee | size_set | 1 | in_review | Goldtex | Measuring in progress |
| Tee | pp | 1 | requested | Goldtex | White and Navy, production fabric |
| Dress | fit | 1 | submitted | Pacific | Shipped, ETA 5 days |
| Jacket | fit | 1 | requested | Goldtex | Black colorway |

### A.12 Costing Scenarios

| Style | Vendor | Status | Labor | OH% | Freight | Duty% | FOB | Landed | Margin |
|---|---|---|---|---|---|---|---|---|---|
| Tee | Goldtex | submitted | $2.50 | 8% | $0.80 | 12% | $9.93 | $12.50 | 50.0% |
| Tee | Pacific | submitted | $2.20 | 10% | $1.10 | 12% | $8.84 | $11.70 | 53.2% |
| Dress | Pacific | submitted | $4.50 | 10% | $1.20 | 12% | $13.57 | $17.40 | 68.4% |
| Hoodie | Goldtex | draft | $3.80 | 8% | $0.90 | 12% | $13.02 | $16.50 | 65.6% |
| Jacket | Goldtex | draft | $8.50 | 10% | $2.00 | 12% | $28.00 | $35.84 | 57.8% |

The Jacket scenario shows two options on the YKK Vislon Zip line: YKK at $1.50 vs SBS Generic at $0.85 — a great compare-options talking point.

### A.13 Comments

- **Fit comments** — 6 on the Tee (across rounds 1 and 2: Shoulder, Hem, Body Length, Grade Rule), 1 on the Dress (Bust dart angle).
- **PP comments** — 4 on the Tee, one per colourway: White (color_match, resolved), Navy (color_match, open — too purple), Sage Green (fabric, blocked on lab dip), Black (trim, resolved — embroidery thread).

### A.14 Approval Records (9 total)

5 style approvals (Tee completed, Dress at design_review, Hoodie at production_review, Jacket at final_approval, Blazer rejected) + 1 costing (Tee at cost_review) + 1 sample (Tee at sample_review) + 2 vendor-submitted artworks at design_review.

---

## Appendix B — Ready-to-Paste Demo Inputs

Every value the presenter types live during the demos in section 5, grouped by demo moment. All names and IDs match the seeded data.

### B.1 New Style (Designer or Admin)

```text
Style No:    L10SS26-DEMO-001
Description: Demo Polo
Brand:       LTD
Label:       LTD London
Design No:   D-2026-DEMO
Category:    Tops
Sub-category: Polos
Type:        Polo
Sub-type:    Short Sleeve
Gender:      Mens
Department:  PRODUCTION
Season:      SS26
Collection:  Mainline
Designer:    Katy Beeson
Size scale:  Adult
Sizes:       S, M, L, XL
Sell price:  30
Retail price: 55
Cost centre: CC-100
Tariff:      6105.10
```

### B.2 New Colourway on Chino Short

```text
Name:    Rust
Hex:     #B7410E
Pantone: 18-1345 TCX
```

### B.3 New BOM Trim Line on Chino Short

```text
Section:     Trim
Trim:        TRM-BTN-001 Corozo 4-Hole Button
Description: Spare Replacement Button
Placement:   Inside left pocket
Qty:         1
Unit:        pcs
Colorway value (all colours): Natural
```

### B.4 New POM on Cable Knit (or Chino Short)

```text
Name:        Knee Width
Description: Flat across at mid-thigh
Tolerance +: 0.5
Tolerance -: 0.5
Values (sizes 28 / 30 / 32 / 34 / 36 / 38):
             28 / 29.5 / 31 / 32.5 / 34 / 35.5
```

For the Cable Knit Jumper (sizes XS–XL):

```text
Name:        Chest Width (1" below armhole)
Description: Measured flat across chest
Tolerance +: 1
Tolerance -: 1
Values (XS / S / M / L / XL):
             46 / 49 / 52 / 55 / 58
```

### B.5 Approval Comments

```text
Submit for design review:
   Ready for design review — please confirm waistband elastic length and back pocket position

Approve at design_review:
   Print colourways confirmed. Move to production review.

Approve at production_review:
   BOM verified. Fabric and trims sourcing confirmed. Proceed to final approval.

Approve at final_approval:
   Pricing confirmed. Margin target met. Greenlight production.

Reject:
   Print colourway needs revision — see attached. Please resubmit with updated lab dip.

Resubmit after rejection:
   Revisions complete. Lapel narrowed from 8cm to 6cm. Shoulder reduced 1.5cm. Ready for re-review.

Bulk reject (must include comment):
   Try again — see individual comments per row.
```

### B.6 Sample Submission (Vendor)

```text
Style:        L10SS26-TSHRT-001 Classic Crew Tee
Sample Type:  pp
Round:        1
Status:       submitted
Notes:        PP sample submitted in White and Navy colorways. Production fabric used. Tracking: DHL 1234567890.
```

Fit sample request from internal Designer:

```text
Style:    L10SS26-SHORT-001 Chino Short
Type:     fit
Round:    1
Vendor:   Goldtex Garments Ltd
Notes:    First fit sample needed in Stone colourway, size M.
```

### B.7 Vendor Cost Quote (Vendor Portal)

```text
Style:        L10AW26-JACK-001 Quilted Puffer Jacket
Vendor:       Goldtex Garments Ltd
Currency:     USD

Line items:
   Fabric  — Outer Shell Nylon Ripstop  — $5.50/m
   Fabric  — Lining Poly Taffeta        — $1.80/m
   Fabric  — Wadding (Recycled Poly)    — $2.20/m
   Trim    — YKK Vislon Zip #5          — $1.50/pc
       (alt option) SBS Generic         — $0.85/pc

Labor cost:    8.50
Overhead %:    10
Freight cost:  2.00
Duty %:        12

Notes: Initial quote based on AW26 BOM. Down-proof stitching included in labor.
```

### B.8 New Costing Scenario (Merchandiser)

```text
Style:        L10SS26-SHORT-001 Chino Short
Vendor:       Goldtex Garments Ltd
Status:       draft
Labor cost:   2.30
Overhead %:   8
Freight cost: 0.95
Duty %:       12
Notes:        Initial Goldtex quote for Diffusion line short. Pending button finish confirmation.
```

### B.9 New Season

```text
Code:        PF27
Name:        Pre-Fall 2027
Year:        2027
Season Type: Pre-Fall
Status:      planning
Start date:  2027-04-01
End date:    2027-08-31
Collection:
  Name:        Capsule
  Description: Limited drop
```

### B.10 New Vendor

```text
Code:           VND-0004
Company:        Thai Silk Co
Contact:        Somchai Thongchai
Email:          somchai@thaisilk.co.th
Phone:          +66 2 555 1234
Country:        Thailand
City:           Bangkok
Capabilities:   Woven, Cut & Sew, Dyeing
Certifications: OEKO-TEX, BSCI
Payment terms:  Net 45 TT
Lead time:      40 days
Rating:         4
Status:         active
```

### B.11 New Vendor Allocation

```text
Vendor:     Pacific Apparel Co
Season:     AW26
Collection: Active
Status:     proposed
Notes:      Initial allocation for AW26 Active line. Style list to follow.
```

### B.12 Fit Comment

```text
Type:    construction
Area:    Hem
Comment: Coverstitch tension on hem could be slightly tighter. Verify on PP sample.
```

### B.13 PP Comment

```text
Colourway:  Navy
Type:       color_match
Component:  Body Fabric
Comment:    Navy is too purple. Re-dip closer to Pantone 19-3933 TCX. Send updated lab dip before next sample.
```

### B.14 New Fabric

```text
ID:           FAB-KNT-DEMO
Supplier ID:  GTX-PIQ-200
Name:         Piqué 200gsm
Construction: Knit
Fiber:        100% Cotton
Weight:       200gsm
Yarn count:   30/1 Ne
Width:        180cm tubular
Mill:         Goldtex Mills
Price:        3.10 USD
MOQ:          500
Lead time:    30 days
Status:       pending
Colourway:    Name=White, Hex=#FFFFFF, Pantone=11-0601 TCX
```

### B.15 New User (Admin)

```text
Name:     Demo Buyer
Email:    demo.buyer@ltdplm.com
Password: buyer123
Role:     viewer
Active:   true
```

### B.16 Tech Pack Publish Comment

```text
Initial production tech pack for SS26 launch — BOM, spec, and approved colourways frozen.
```

### B.17 Share Link

```text
Style:      L10SS26-TSHRT-001 Classic Crew Tee
Expires at: 7 days from now
```

After creation, copy the public URL and open in an incognito window to demo passwordless tech pack download.

### B.18 Bulk Import — minimal styles row

The styles template (downloadable from the Bulk Import page) has columns matching the style schema. A minimal valid row:

```text
styleNo,description,brand,label,category,subCategory,type,gender,department,season,collection,designer,sizeScaleName,sizes,sellPrice,retailPrice,status
L10SS26-IMP-001,Imported Tee,LTD,LTD London,Tops,Tees,T-Shirt,Unisex,PRODUCTION,SS26,Mainline,Katy Beeson,Adult,"S,M,L,XL",24,42,draft
L10SS26-IMP-002,Imported Polo,LTD,LTD London,Tops,Polos,Polo,Mens,PRODUCTION,SS26,Mainline,Katy Beeson,Adult,"S,M,L,XL",30,55,draft
```

---

## Appendix C — Per-Role Permission Quick Reference

Plain-English summary of who can do what. The canonical machine-readable matrix is in [TESTING_GUIDE.md](TESTING_GUIDE.md) Appendix A.

### Admin
- Can do everything in the system: create, edit, delete every entity; approve at every stage; manage users; revoke tech pack versions; override status fields.
- Only role allowed in `/users`.

### Designer (Katy Beeson)
- **Can**: create and edit styles in `draft` or `rejected`; create/edit fabrics, trims, artworks, mills; submit styles for approval; approve at `design_review` and `sample_review`; create samples and fit/PP comments; publish tech pack versions; create share links.
- **Cannot**: delete styles or library items (admin only); approve at `production_review` or `final_approval`; create or edit vendors and vendor allocations; manage users.

### Merchandiser (Sarah Mitchell)
- **Can**: create/edit vendors, vendor allocations, seasons, and global colours; create/edit costing scenarios; update style pricing fields; approve at `final_approval` and `cost_review`; publish tech pack versions (UI button is hidden — can be done via API); export costing rollups.
- **Cannot**: create new styles; edit BOM/Spec/images; approve at `design_review` or `production_review`; manage users.

### Production (James Taylor)
- **Can**: read styles, BOMs, specs; create/update samples; create fit comments; approve at `production_review` and `sample_review`.
- **Cannot**: create or edit styles; edit BOM/Spec; approve at `design_review` or `final_approval`; create vendors or seasons; manage users.

### Viewer (Alex Viewer)
- **Can**: read every page (styles, BOM, spec, samples, comments, costing, tech packs, libraries, vendors).
- **Cannot**: create, edit, delete, submit, approve, or reject anything. Approve buttons and Save buttons are hidden across the UI.

### Vendor (Chen Wei — Goldtex, Anya Sharma — Pacific)
- **Can**: log in to the vendor portal at `/vendor`; view styles allocated to their company; submit samples for those styles; submit cost quotes; upload vendor-supplied artworks (which enter the artwork approval workflow).
- **Cannot**: access the internal sidebar; view styles allocated to other vendors (server-side scoping is in progress — see [Appendix D](#appendix-d--troubleshooting--demo-tips)); edit any field on a style; access user management, seasons admin, or library management.

---

## Appendix D — Troubleshooting & Demo Tips

### D.1 Reset demo data

If a demo run leaves the data in a weird state (e.g. you approved everything and want to demo the rejection flow again):

```bash
# 1. Drop the database (local Mongo)
mongosh ltd-plm --eval "db.dropDatabase()"

# 2. Re-seed
cd server && npm run seed
```

For shared dev databases, use the safer `npm run seed:dev -- --yes` which has a production-host guard.

### D.2 Open multiple roles in parallel

Cookies and JWTs are scoped per browser session. The cleanest setup for a demo:

- **Window 1**: Chrome normal — Admin
- **Window 2**: Chrome incognito — Designer
- **Window 3**: Firefox — Merchandiser or Vendor
- **Window 4**: Safari — Viewer or second Vendor

Or use four Chrome profiles (one per role).

### D.3 Known gotchas to call out (or avoid) during a demo

- **Vendor lands on internal sidebar after login** — bug F4. After logging in as `vendor1@ltdplm.com`, the URL is `/` and the internal sidebar appears. Manually navigate to `/vendor` to enter the vendor portal demo.
- **Submit-for-approval is not yet role-gated** — bug F10. Viewers and vendors can technically submit a style for approval via API. Don't demo this; stick to Designer/Admin for submissions.
- **Status field can be set directly via API** — bug F5. Don't open DevTools mid-demo or the audience may notice.
- **Vendor cross-scope reads** — bug F2. A vendor can technically read another vendor's styles/artworks/costings via direct ID. Don't demo URL hacking.
- **Sample status not auto-updated when sample_review approval completes** — bug F9. After approving the sample_review at the cross-style Approvals page, the underlying Sample document still shows the previous status. Open and edit the sample manually if you need it green.
- **Tech Pack publish button hidden for Merchandiser/Production** — UI/API mismatch. The API allows it; the UI hides it. Demo Publish as Designer or Admin.
- **Tech pack stale after BOM edit** — publish a new version after any meaningful BOM/spec edit so the PDF reflects the latest data.

### D.4 Common questions from a demo audience

- *"Can a single style live across multiple seasons?"* — Today, one style links to one season + collection. Carry-over needs a new style number per season (use bulk import to clone).
- *"Can a vendor see which other vendor is bidding?"* — No. Vendors only see their own scenarios.
- *"What happens to the audit trail if a style is deleted?"* — Style + BOM + Spec are removed. The audit log entries remain but reference an orphaned ID. Admin-only operation.
- *"How are notifications delivered?"* — In-app only today. `@user` mentions in fit comments fan out to the bell. Email/Slack are roadmap items.
- *"Where do permissions live?"* — Server-side in `server/middleware/authorize.js` and route-level role gates. Canonical matrix is in [TESTING_GUIDE.md](TESTING_GUIDE.md) Appendix A.

### D.5 Backend health check

If something seems off mid-demo, hit:

```bash
curl http://localhost:5001/api/health
# {"status":"ok"}
```

If the response is anything else, restart the server (`cd server && npm run dev`).

### D.6 Logs

- Server logs: terminal running `npm run dev` in `server/`.
- Client errors: browser DevTools console.
- Nothing should require a database admin tool during a demo. If it does, the seed needs a re-run.

---

*End of guide. For QA test cases see [TESTING_GUIDE.md](TESTING_GUIDE.md). For setup and infrastructure see [README.md](README.md).*
