# LTD PLM — Manual Testing Guide

## Prerequisites

- MongoDB running on `localhost:27017`
- Seed data loaded: `cd server && npm run seed`
- Backend running: `cd server && npm start` (port 5001)
- Frontend running: `cd client && npm run dev`

## Test Login Credentials

| Email | Password | Role | Capabilities |
|-------|----------|------|-------------|
| admin@ltdplm.com | admin123 | Admin | Full access to everything |
| designer@ltdplm.com | designer123 | Designer | Create/edit styles, approve design_review |
| merch@ltdplm.com | merch123 | Merchandiser | Pricing, final_approval, costing, vendors |
| production@ltdplm.com | production123 | Production | production_review, samples, BOM review |
| viewer@ltdplm.com | viewer123 | Viewer | Read-only access to all data |
| vendor1@ltdplm.com | vendor123 | Vendor | Goldtex — vendor portal, samples, cost quotes |
| vendor2@ltdplm.com | vendor123 | Vendor | Pacific — vendor portal, samples, cost quotes |

## Seeded Data Summary (for reference during testing)

| Style | Status | Key Feature to Demo |
|-------|--------|-------------------|
| L10SS26-TSHRT-001 — Classic Crew Tee | approved | Full lifecycle, tech pack, samples, costing comparison |
| L10SS26-DRESS-001 — Floral Midi Dress | design_review | Pending design approval, AOP print BOM |
| L10SS26-SHORT-001 — Chino Short | draft | Live editing, submit for approval |
| L10SS26-HOODIE-001 — Relaxed Hoodie | production_review | Production team review |
| L10AW26-JACK-001 — Quilted Puffer Jacket | final_approval | Merchandiser final sign-off |
| L10AW26-KNIT-001 — Cable Knit Jumper | draft | Empty BOM/spec for live demo entry |
| L10SS26-BLAZE-001 — Linen Blend Blazer | rejected | Rejection reason visible, resubmit flow |

---

## 1. Login and Authentication

### TC-1.1: Successful login
- **Precondition**: App running, seed data loaded
- **Steps**:
  1. Navigate to `/login`
  2. Enter `admin@ltdplm.com` / `admin123`
  3. Click Login
- **Expected**: Redirected to Dashboard. Welcome message shows "Welcome, Admin User"

### TC-1.2: Login with each role
- **Steps**: Repeat TC-1.1 for each of the 7 user accounts in the credentials table
- **Expected**: Each login succeeds. Sidebar navigation matches role permissions (e.g. vendor sees Vendor Portal, not full sidebar)

### TC-1.3: Invalid credentials
- **Steps**:
  1. Enter `admin@ltdplm.com` / `wrongpassword`
  2. Click Login
- **Expected**: Error message displayed. User stays on login page.

### TC-1.4: Access protected route without login
- **Steps**: Clear localStorage/cookies, navigate directly to `/styles`
- **Expected**: Redirected to `/login`

### TC-1.5: JWT expiry
- **Steps**: Login, manually delete `token` from localStorage, navigate to any page
- **Expected**: Redirected to login page

---

## 2. Dashboard

### TC-2.1: Overview tab — statistics
- **Login as**: Admin
- **Steps**: Navigate to `/` (Dashboard)
- **Expected**:
  - Total Styles: 7
  - Approved: 1
  - Drafts: 2 (Short, Cable Knit)
  - In Review: 4 (Dress, Hoodie, Jacket, Blazer — rejected counts as neither draft nor approved)
  - "Recently Updated Styles" table shows 5 most recent styles

### TC-2.2: Season Overview tab
- **Steps**: Click "Season Overview" tab
- **Expected**: Table shows active and planning seasons (SS26 active, AW26 planning, RES27 planning). Archived seasons (SS25, AW25) should be filtered out.

### TC-2.3: Sample Tracker tab
- **Steps**: Click "Sample Tracker" tab
- **Expected**:
  - Total Samples: 6
  - Approved: 2
  - Rejected: 0
  - In Progress: 4 (requested + submitted + in_review)
  - Progress bar shows approval rate

### TC-2.4: Pending Approvals tab (role-dependent)
- **Login as**: Admin
- **Expected**: "Pending Approvals" tab appears with count. Shows all pending items:
  - Dress at design_review (style)
  - Hoodie at production_review (style)
  - Jacket at final_approval (style)
  - Tee at cost_review (costing)
  - Tee at sample_review (sample)

- **Login as**: Designer
- **Expected**: Shows only design_review + sample_review items (Dress style, Tee sample)

- **Login as**: Production
- **Expected**: Shows only production_review + sample_review items (Hoodie style, Tee sample)

- **Login as**: Merchandiser
- **Expected**: Shows only final_approval + cost_review items (Jacket style, Tee costing)

- **Login as**: Viewer
- **Expected**: "Pending Approvals" tab does NOT appear

---

## 3. Season Management

### TC-3.1: View seasons list
- **Login as**: Admin
- **Steps**: Navigate to `/seasons`
- **Expected**: 5 seasons listed with code, name, year, type, status, date range

### TC-3.2: Create a new season
- **Login as**: Admin or Merchandiser
- **Steps**:
  1. Click "Add Season"
  2. Fill: Code=`PF27`, Name=`Pre-Fall 2027`, Year=2027, Type=Pre-Fall, Status=planning
  3. Set start/end dates
  4. Add a collection: Name=`Capsule`, Description=`Limited drop`
  5. Save
- **Expected**: Season created. Appears in list.

### TC-3.3: Edit season
- **Steps**:
  1. Click on AW26 season
  2. Change status from `planning` to `active`
  3. Save
- **Expected**: Status updated. Tag colour changes to green.

### TC-3.4: Delete season
- **Login as**: Admin
- **Steps**: Delete the PF27 season created in TC-3.2
- **Expected**: Season removed from list

### TC-3.5: Role restriction — Viewer cannot create
- **Login as**: Viewer
- **Steps**: Navigate to `/seasons`
- **Expected**: No "Add Season" button visible. API should return 403 if attempted.

---

## 4. Material Libraries

### 4A. Fabric Library

#### TC-4A.1: View fabric list
- **Steps**: Navigate to `/fabrics`
- **Expected**: 7 fabrics listed. Columns: Fabric ID, Name, Construction, Weight, Status

#### TC-4A.2: View fabric detail
- **Steps**: Click on `FAB-KNT-001 — Single Jersey 160gsm`
- **Expected**: Full detail shown: fiber content, yarn count, width, supplier, colorways (4 swatches), test results (3 tests all pass), status = approved

#### TC-4A.3: Create new fabric
- **Login as**: Designer
- **Steps**:
  1. Click "Add Fabric"
  2. Fill: ID=`FAB-KNT-004`, Name=`Piqué 200gsm`, Construction=Knit, Fiber=100% Cotton, Weight=200
  3. Add a colorway: Name=White, Hex=#FFFFFF
  4. Save
- **Expected**: Fabric created with status `pending`

#### TC-4A.4: Edit fabric — change status to approved
- **Login as**: Admin
- **Steps**: Edit `FAB-WVN-003` (Viscose Crepe, currently `pending`), change status to `approved`
- **Expected**: Status updated to approved

#### TC-4A.5: Delete fabric
- **Login as**: Admin
- **Steps**: Delete the fabric created in TC-4A.3
- **Expected**: Fabric removed

### 4B. Trim Library

#### TC-4B.1: View trim list
- **Steps**: Navigate to `/trims`
- **Expected**: 8 trims listed with type icons (Thread, Zipper, Button, Elastic, Snap, Label)

#### TC-4B.2: Create/edit/delete trim
- **Steps**: Same pattern as fabric CRUD tests
- **Expected**: Standard CRUD operations work. Types: Button, Zipper, Elastic, Thread, Snap, Label, Other

### 4C. Artwork Library

#### TC-4C.1: View artwork list
- **Steps**: Navigate to `/artworks`
- **Expected**: 5 artworks listed. Types: Label, Hangtag, Print, Embroidery, Packaging

#### TC-4C.2: Upload artwork file
- **Login as**: Designer
- **Steps**:
  1. Open artwork `ART-PRT-001` (Tropical Leaf AOP)
  2. Upload a file (image/PDF)
- **Expected**: File appears in artwork files list with version

#### TC-4C.3: Create/edit/delete artwork
- **Steps**: Standard CRUD pattern
- **Expected**: Works for Admin and Designer roles

---

## 5. Style Management

### TC-5.1: View style list
- **Login as**: Admin
- **Steps**: Navigate to `/styles`
- **Expected**: 7 styles listed. Columns include Style No, Description, Category, Status (with colour-coded tags)

### TC-5.2: Filter styles
- **Steps**:
  1. Filter by status = `draft` → shows 2 styles (Short, Cable Knit)
  2. Filter by category = `Tops` → shows 2 styles (Tee, Hoodie)
  3. Filter by season = `SS26` → shows 5 styles
  4. Search by keyword "Blazer" → shows 1 style
- **Expected**: Filters work individually and in combination. Pagination works.

### TC-5.3: Create new style
- **Login as**: Designer
- **Steps**:
  1. Navigate to `/styles/new`
  2. Fill all general fields: Style No, Description, Brand, Label, Category, etc.
  3. Select Season = SS26, Collection = Mainline
  4. Set sizes and pricing
  5. Save
- **Expected**: Style created with `draft` status. Redirects to style detail page. BOM and Spec records auto-created (empty).

### TC-5.4: Edit style general info
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short (draft)
  2. Change description to "Chino Short — Updated"
  3. Save
- **Expected**: Description updated. Audit history records the change.

### TC-5.5: Style is read-only when not in draft/rejected
- **Login as**: Designer
- **Steps**: Open the Classic Crew Tee (approved)
- **Expected**: General tab fields are disabled/read-only. No save button. Colors, BOM, Spec tabs are view-only.

### TC-5.6: Upload style images
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short (draft)
  2. Upload an image via the General tab
- **Expected**: Image appears in the image gallery. Can set as primary. Can delete.

### TC-5.7: Delete style
- **Login as**: Admin
- **Steps**: Delete one style from the list
- **Expected**: Style removed. Associated BOM and Spec also deleted.

### TC-5.8: Role restriction
- **Login as**: Viewer
- **Steps**: Navigate to `/styles`
- **Expected**: Can view styles. Cannot see "New Style" button. Opening a style shows read-only view.

---

## 6. Style Colors Tab

### TC-6.1: View colours
- **Steps**: Open Classic Crew Tee → Colors tab
- **Expected**: 4 colours displayed with hex swatches, Pantone refs, lab dip statuses

### TC-6.2: Add a colour
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short (draft) → Colors tab
  2. Add colour: Name=`Rust`, Hex=#B7410E, Pantone=`18-1345 TCX`
  3. Save
- **Expected**: New colour appears. Lab dip status defaults to `pending`.

### TC-6.3: Edit lab dip status
- **Steps**: Change a colour's lab dip status from `pending` to `submitted`
- **Expected**: Status updated. Colour tag reflects the new status.

### TC-6.4: Remove a colour
- **Steps**: Remove the colour added in TC-6.2
- **Expected**: Colour removed from the list

---

## 7. BOM Editor

### TC-7.1: View populated BOM
- **Steps**: Open Classic Crew Tee → BOM tab
- **Expected**: 6 sections displayed: Fabric (2 items), Trim (1), Labels (3), Branding (1), Packaging (2), Make (2). Total 11 items. Fabric/Trim items show library references. Colorway columns show per-colour values.

### TC-7.2: View BOM for Dress
- **Steps**: Open Floral Midi Dress → BOM tab
- **Expected**: 6 sections with items. AOP print referenced in Branding. Colorway values differ per colour (Pink ground/Blue ground).

### TC-7.3: Add BOM item
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short (draft) → BOM tab
  2. The BOM should already have items. Add a new item to the Trim section.
  3. Select a trim from the library
  4. Set placement, quantity, unit
  5. Fill colorway values for each colour
  6. Save
- **Expected**: Item added. BOM saved successfully.

### TC-7.4: Edit BOM — add colorway values
- **Steps**:
  1. Open a BOM item with colorway columns
  2. Edit one colorway value
  3. Save
- **Expected**: Value updated and persisted on reload

### TC-7.5: BOM read-only for non-draft styles
- **Steps**: Open Hoodie (production_review) → BOM tab
- **Expected**: BOM displayed but editing is disabled. No save button.

### TC-7.6: Make Notes
- **Steps**: Check the "Make Notes" section at the bottom of the Tee BOM
- **Expected**: 2 notes displayed: topstitch and shoulder tape instructions

---

## 8. Specification Editor

### TC-8.1: View populated spec
- **Steps**: Open Classic Crew Tee → Specification tab
- **Expected**: 7 POMs listed with size-graded values (XS through XXL). Tolerances shown (+/- values).

### TC-8.2: View Dress spec
- **Steps**: Open Floral Midi Dress → Specification tab
- **Expected**: 7 POMs with values for sizes 6-16 (Bust, Waist, Hip, Body Length, Sleeve, Shoulder, Skirt Length)

### TC-8.3: Add a POM
- **Login as**: Designer
- **Steps**:
  1. Open Cable Knit Jumper (draft, empty spec) → Specification tab
  2. Add POM: Name="Chest Width", Description="Flat across chest"
  3. Enter values for each size
  4. Set tolerances
  5. Save
- **Expected**: Measurement saved. Appears in spec grid.

### TC-8.4: Upload sketch
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short → Specification tab
  2. Upload a sketch image (technical drawing)
- **Expected**: Sketch appears with label. Can delete.

### TC-8.5: Spec read-only for non-draft styles
- **Steps**: Open Hoodie (production_review) → Specification tab
- **Expected**: 6 POMs displayed. Editing disabled.

---

## 9. Approval Workflow

### TC-9.1: Submit for approval (draft → design_review)
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short (draft) → Approval tab
  2. Click "Submit for Approval"
  3. Add comment: "Ready for design review"
  4. Confirm
- **Expected**:
  - Style status changes to `design_review`
  - Approval record created with history entry
  - Style becomes read-only
  - Appears in pending approvals for Admin and Designer

### TC-9.2: Approve at design_review (→ production_review)
- **Login as**: Designer or Admin
- **Steps**:
  1. Open Floral Midi Dress (design_review) → Approval tab
  2. Click "Approve"
  3. Add comment: "Design approved"
- **Expected**:
  - Style status changes to `production_review`
  - Approval history shows: submitted → approved at design_review
  - Now appears in Production user's pending queue

### TC-9.3: Approve at production_review (→ final_approval)
- **Login as**: Production
- **Steps**:
  1. Open Relaxed Hoodie (production_review) → Approval tab
  2. Click "Approve"
  3. Add comment: "BOM verified, proceed"
- **Expected**:
  - Style status changes to `final_approval`
  - Now appears in Merchandiser's pending queue

### TC-9.4: Approve at final_approval (→ approved)
- **Login as**: Merchandiser
- **Steps**:
  1. Open Quilted Puffer Jacket (final_approval) → Approval tab
  2. Click "Approve"
  3. Add comment: "Pricing confirmed, go ahead"
- **Expected**:
  - Style status changes to `approved`
  - Approval current stage = `completed`
  - Style is now fully approved and read-only

### TC-9.5: Reject at any stage
- **Login as**: Admin
- **Steps**:
  1. Open Floral Midi Dress (if still in review) → Approval tab
  2. Click "Reject"
  3. Add comment: "Print colourway needs revision"
- **Expected**:
  - Style status changes to `rejected`
  - Approval history records rejection with comment
  - Style becomes editable again (draft/rejected enables editing)

### TC-9.6: Resubmit after rejection
- **Login as**: Designer
- **Steps**:
  1. Open Linen Blend Blazer (rejected) → Approval tab
  2. View rejection reason in history: "Pattern proportions need revision..."
  3. Make edits to the style (general tab should be editable)
  4. Submit for approval again
- **Expected**:
  - Style status changes back to `design_review`
  - New submission entry added to approval history
  - Previous rejection history preserved

### TC-9.7: Role gate — wrong role cannot approve
- **Login as**: Designer
- **Steps**: Open Hoodie (production_review) → Approval tab → Try to approve
- **Expected**: Approve button either hidden or returns 403 error. Only Production/Admin can approve at this stage.

### TC-9.8: Role gate — Viewer cannot submit or approve
- **Login as**: Viewer
- **Steps**: Open any style → Approval tab
- **Expected**: No submit/approve/reject buttons visible

---

## 10. Samples

### TC-10.1: View samples for a style
- **Steps**: Open Classic Crew Tee → Samples tab
- **Expected**: 4 samples listed:
  - Fit Round 1 (approved)
  - Fit Round 2 (approved)
  - Size Set Round 1 (in_review)
  - PP Round 1 (requested)

### TC-10.2: Create sample request
- **Login as**: Designer
- **Steps**:
  1. Open Chino Short → Samples tab
  2. Click "Request Sample"
  3. Select type=`fit`, round=1, vendor=Goldtex
  4. Add notes: "First fit sample needed in Stone colourway"
  5. Save
- **Expected**: Sample created with status `requested`

### TC-10.3: Update sample status
- **Login as**: Production
- **Steps**:
  1. Open a sample with status `in_review`
  2. Change status to `approved`
  3. Add overall notes
- **Expected**: Status updated. reviewedBy and reviewedDate auto-populated.

### TC-10.4: Upload sample images
- **Login as**: Designer
- **Steps**: Open a sample → upload images
- **Expected**: Images appear in sample detail

### TC-10.5: Vendor creates sample
- **Login as**: vendor1@ltdplm.com
- **Steps**: Create a sample submission via vendor portal
- **Expected**: Sample created and linked to vendor

### TC-10.6: Delete sample
- **Login as**: Admin
- **Steps**: Delete a sample
- **Expected**: Sample removed

---

## 11. Fit Comments

### TC-11.1: View fit comments
- **Steps**: Open Classic Crew Tee → Fit Comments tab
- **Expected**: 6 comments for Tee across rounds 1 and 2. Types: fit, construction, grading. Some resolved, some open.

### TC-11.2: Filter by round
- **Steps**: Filter to Round 1 only
- **Expected**: Shows 4 comments (shoulder, hem, body length, grade rule)

### TC-11.3: Create fit comment
- **Login as**: Designer
- **Steps**:
  1. Click "Add Comment"
  2. Select type=`fit`, area=`Neckline`
  3. Enter comment: "Neckline opening too tight for size XL. Increase by 1cm."
  4. Save
- **Expected**: Comment created. Appears in list with "Open" status.

### TC-11.4: Resolve fit comment
- **Steps**:
  1. Find an unresolved comment
  2. Click "Resolve"
- **Expected**: Comment marked as resolved. Shows resolver name and date.

### TC-11.5: View Dress fit comment
- **Steps**: Open Floral Midi Dress → Fit Comments tab
- **Expected**: 1 pattern comment about bust dart angle

---

## 12. PP Comments

### TC-12.1: View PP comments
- **Steps**: Open Classic Crew Tee → PP Comments tab
- **Expected**: 4 comments, each linked to a specific colour. Types: color_match, fabric, trim.

### TC-12.2: Filter by colour
- **Steps**: Filter to Navy colour
- **Expected**: Shows 1 comment (navy shade too purple)

### TC-12.3: Create PP comment
- **Login as**: Designer
- **Steps**:
  1. Click "Add Comment"
  2. Select colour, type=`construction`, component=`Hem Stitch`
  3. Enter comment
  4. Save
- **Expected**: Comment created for the selected colourway

### TC-12.4: Resolve PP comment
- **Steps**: Resolve the open Navy color_match comment
- **Expected**: Marked resolved

---

## 13. Costing

### TC-13.1: View costing scenarios
- **Steps**: Open Classic Crew Tee → Costing tab
- **Expected**: 2 scenarios listed:
  - Goldtex: FOB $9.93, Landed $12.50, Margin 50%
  - Pacific: FOB $8.84, Landed $11.70, Margin 53.2%

### TC-13.2: Compare scenarios
- **Steps**: Click "Compare" (if available)
- **Expected**: Side-by-side comparison of both quotes showing line item costs, totals, and margin vs sell price ($25)

### TC-13.3: Create costing scenario
- **Login as**: Merchandiser
- **Steps**:
  1. Open Chino Short → Costing tab
  2. Click "Add Scenario" or "Generate from BOM"
  3. Select vendor, fill line item costs
  4. Set labor, overhead, freight, duty
  5. Save
- **Expected**: Scenario created. Totals auto-calculated.

### TC-13.4: Generate costing from BOM
- **Login as**: Merchandiser
- **Steps**: Use the "Generate from BOM" feature for Chino Short
- **Expected**: Line items pre-populated from BOM sections. User fills in unit costs.

### TC-13.5: Vendor submits cost quote
- **Login as**: vendor1@ltdplm.com
- **Steps**: Navigate to vendor portal → Costing → Submit a quote for an allocated style
- **Expected**: Costing scenario created with vendor link. Status = draft or submitted.

### TC-13.6: View Jacket draft costing
- **Steps**: Open Quilted Puffer Jacket → Costing tab
- **Expected**: 1 draft scenario with FOB $28.00. Shows two options for YKK Vislon Zip (YKK vs SBS Generic).

---

## 14. Vendor Management

### TC-14.1: View vendor list
- **Login as**: Admin
- **Steps**: Navigate to `/vendors`
- **Expected**: 3 vendors listed: Goldtex, Pacific, EuroStitch. Shows capabilities, rating, status.

### TC-14.2: Create vendor
- **Login as**: Merchandiser
- **Steps**:
  1. Click "Add Vendor"
  2. Fill: Code=`VND-0004`, Company=`Thai Silk Co`, Contact=`Somchai`, etc.
  3. Set capabilities, certifications, payment terms
  4. Save
- **Expected**: Vendor created with status `active`

### TC-14.3: Edit vendor
- **Steps**: Edit EuroStitch → change rating from 5 to 4
- **Expected**: Rating updated

### TC-14.4: Delete vendor
- **Login as**: Admin
- **Steps**: Delete vendor created in TC-14.2
- **Expected**: Vendor removed

---

## 15. Vendor Allocations

### TC-15.1: View allocations
- **Login as**: Admin
- **Steps**: Navigate to vendor allocations (via vendors page or dedicated section)
- **Expected**: 5 allocations listed:
  - Goldtex / SS26 / Mainline (confirmed)
  - Pacific / SS26 / Diffusion (confirmed)
  - Goldtex / SS26 / Collab (confirmed)
  - Goldtex / AW26 / Premium (proposed)
  - EuroStitch / AW26 / Mainline (proposed)

### TC-15.2: Create allocation
- **Login as**: Merchandiser
- **Steps**:
  1. Create new allocation: Vendor=Pacific, Season=AW26, Collection=Active
  2. Allocate styles from AW26 Active collection
  3. Status = proposed
  4. Save
- **Expected**: Allocation created

### TC-15.3: Update allocation status
- **Steps**: Change Goldtex / AW26 / Premium from `proposed` to `confirmed`
- **Expected**: Status updated. Tag colour changes.

### TC-15.4: Delete allocation
- **Login as**: Admin
- **Steps**: Delete the allocation created in TC-15.2
- **Expected**: Allocation removed

---

## 16. Vendor Portal

### TC-16.1: Vendor dashboard
- **Login as**: vendor1@ltdplm.com (Goldtex)
- **Steps**: Should land on `/vendor` dashboard
- **Expected**:
  - Seasons Allocated: 3 (SS26 Mainline, SS26 Collab, AW26 Premium)
  - Total Styles Assigned: shows count of allocated styles
  - Active Allocations: 2 (the confirmed ones)
  - Current Allocations table shows all allocations with style numbers

### TC-16.2: View allocated styles
- **Steps**: Navigate to `/vendor/styles`
- **Expected**: Shows only styles allocated to Goldtex. Should include Tee, Dress (Mainline), Hoodie (Collab), Jacket (Premium).

### TC-16.3: Vendor 2 dashboard
- **Login as**: vendor2@ltdplm.com (Pacific)
- **Expected**:
  - Seasons Allocated: 1 (SS26 Diffusion)
  - Total Styles Assigned: 1 (Chino Short)
  - Active Allocations: 1

### TC-16.4: Vendor submits sample
- **Login as**: vendor1@ltdplm.com
- **Steps**: Navigate to `/vendor/samples` → create/submit a sample
- **Expected**: Sample created linked to the vendor

### TC-16.5: Vendor submits cost quote
- **Login as**: vendor1@ltdplm.com
- **Steps**: Navigate to `/vendor/costing` → create a cost quote
- **Expected**: Costing scenario created with vendor link

### TC-16.6: Vendor cannot access internal pages
- **Login as**: vendor1@ltdplm.com
- **Steps**: Try to navigate to `/users`, `/seasons`, `/fabrics`
- **Expected**: Redirected to vendor portal or access denied

---

## 17. Tech Pack PDF

### TC-17.1: Download tech pack for approved style
- **Login as**: Any authenticated user
- **Steps**:
  1. Open Classic Crew Tee → click "Download Tech Pack"
- **Expected**: PDF downloads in new tab. Contains:
  - Style header (style no, description, season, brand)
  - Colours with swatches
  - BOM with all 6 sections and line items
  - Specification measurements grid
  - Fit comments summary
  - PP comments summary

### TC-17.2: Download tech pack for style with full data
- **Steps**: Try downloading tech pack for Floral Midi Dress
- **Expected**: PDF generates with available data (BOM, spec, comments)

### TC-17.3: Download tech pack for style with minimal data
- **Steps**: Try downloading tech pack for Cable Knit Jumper (empty BOM/spec)
- **Expected**: PDF still generates. Empty sections should show gracefully (no errors).

---

## 18. Bulk Import

### TC-18.1: Download template
- **Login as**: Admin or Designer
- **Steps**:
  1. Open Bulk Import modal
  2. Select entity: `styles`
  3. Click "Download Template"
- **Expected**: Excel file downloads with correct column headers and sample data rows

### TC-18.2: Download templates for all entities
- **Steps**: Download templates for `styles`, `fabrics`, `trims`, `artworks`
- **Expected**: Each template has entity-specific columns

### TC-18.3: Preview import
- **Steps**:
  1. Fill the styles template with 2-3 new styles
  2. Upload via Bulk Import
  3. Click "Preview"
- **Expected**: Preview table shows parsed rows. Duplicate detection highlights any conflicts with existing style numbers.

### TC-18.4: Execute import
- **Steps**: After preview, confirm import
- **Expected**: Styles created in database. Appear in style list.

### TC-18.5: Import with errors
- **Steps**: Upload a template with missing required fields
- **Expected**: Validation errors shown in preview. Import blocked or partial.

### TC-18.6: Role restriction
- **Login as**: Viewer
- **Expected**: Bulk Import option not available or returns 403

---

## 19. Audit History

### TC-19.1: View style audit trail
- **Steps**: Open Classic Crew Tee → History tab
- **Expected**: Audit entries showing creation and updates with:
  - Action type (create/update)
  - Changed fields with old/new values
  - User who made the change
  - Timestamp

### TC-19.2: Audit after edit
- **Steps**:
  1. Edit Chino Short (change description)
  2. Go to History tab
- **Expected**: New audit entry showing the field change with old and new values

### TC-19.3: Audit for library items
- **Steps**: Edit a Fabric → check audit trail via API: `GET /api/audit/Fabric/{fabricId}`
- **Expected**: Audit log returned with change history

---

## 20. User Management

### TC-20.1: View users list
- **Login as**: Admin
- **Steps**: Navigate to `/users`
- **Expected**: 7 users listed with name, email, role, active status

### TC-20.2: Create user
- **Steps**:
  1. Click "Add User"
  2. Fill: Name=`Test User`, Email=`test@ltdplm.com`, Password=`test123`, Role=`designer`
  3. Save
- **Expected**: User created. Can login with new credentials.

### TC-20.3: Edit user role
- **Steps**: Change the test user's role from `designer` to `merchandiser`
- **Expected**: Role updated. User's permissions change on next login.

### TC-20.4: Deactivate user
- **Steps**: Set test user's isActive to false
- **Expected**: User cannot login (should be rejected at auth)

### TC-20.5: Delete user
- **Steps**: Delete the test user
- **Expected**: User removed from list

### TC-20.6: Role restriction — non-admin cannot access
- **Login as**: Designer
- **Steps**: Navigate to `/users`
- **Expected**: Redirected away. Route is protected for admin only.

---

## 21. Role-Based Access Control (Cross-Cutting)

### TC-21.1: Admin — full access
- **Login as**: Admin
- **Steps**: Navigate to every page, perform CRUD on every entity
- **Expected**: All operations succeed. Admin can approve at any stage.

### TC-21.2: Designer — create and design review
- **Login as**: Designer
- **Allowed**:
  - Create/edit styles (in draft/rejected)
  - Create/edit fabrics, trims, artworks
  - Submit styles for approval
  - Approve/reject at design_review stage
  - Approve at sample_review
  - Create samples, fit/pp comments
- **Not Allowed**:
  - Manage users
  - Approve at production_review or final_approval
  - Create/edit vendors
  - Delete anything (only admin can delete)

### TC-21.3: Merchandiser
- **Login as**: Merchandiser
- **Allowed**:
  - Approve/reject at final_approval stage
  - Approve at cost_review
  - Create/edit vendors, vendor allocations, seasons
  - Create/edit costing scenarios
  - Update style pricing fields
- **Not Allowed**:
  - Create styles
  - Manage users
  - Approve at design_review or production_review

### TC-21.4: Production
- **Login as**: Production
- **Allowed**:
  - Approve/reject at production_review stage
  - Approve at sample_review
  - Create/update samples
  - Create fit comments
- **Not Allowed**:
  - Create/edit styles
  - Approve at design_review or final_approval
  - Manage users, vendors

### TC-21.5: Viewer — read-only
- **Login as**: Viewer
- **Allowed**: View all pages, styles, BOM, specs, samples, etc.
- **Not Allowed**: Create, edit, delete anything. No approval buttons.

### TC-21.6: Vendor — portal only
- **Login as**: vendor1@ltdplm.com
- **Allowed**: Vendor dashboard, view allocated styles, submit samples, submit cost quotes
- **Not Allowed**: Access internal pages (styles list, seasons, user management, libraries)

---

## 22. Negative and Edge Cases

### TC-22.1: Duplicate style number
- **Steps**: Try creating a style with styleNo `L10SS26-TSHRT-001` (already exists)
- **Expected**: Error message about duplicate style number

### TC-22.2: Submit draft with incomplete data
- **Steps**: Create a minimal style (just styleNo and description), try to submit for approval
- **Expected**: Either validation prevents submission or it succeeds (verify which behaviour is intended)

### TC-22.3: Concurrent edits
- **Steps**: Open same style in two browser tabs, edit in both, save both
- **Expected**: Last save wins (no crash). Verify data integrity.

### TC-22.4: Large file upload
- **Steps**: Upload a very large image (>5MB) for a style
- **Expected**: Either accepted or rejected with appropriate error message about file size

### TC-22.5: Invalid API calls
- **Steps**: Use browser DevTools to call `PUT /api/styles/:id` with invalid data (e.g. invalid status)
- **Expected**: 400 error with meaningful message

### TC-22.6: SQL/NoSQL injection
- **Steps**: Enter `{"$gt":""}` as a search term or in a field value
- **Expected**: Handled safely, no data leak or crash

### TC-22.7: XSS attempt
- **Steps**: Enter `<script>alert('xss')</script>` in a style description
- **Expected**: Rendered as text, not executed

### TC-22.8: Access style belonging to other vendor
- **Login as**: vendor2@ltdplm.com (Pacific, allocated to Diffusion)
- **Steps**: Try to access a Goldtex-allocated style directly via URL
- **Expected**: Verify whether vendor scoping is enforced (note: server-side vendorScope middleware exists but may not be wired to routes)

### TC-22.9: Approve at wrong stage
- **Login as**: Designer
- **Steps**: Try to approve a style at `production_review` via API
- **Expected**: 403 Forbidden — "You do not have permission to approve this stage"

### TC-22.10: Delete style that has samples/costing
- **Login as**: Admin
- **Steps**: Delete Classic Crew Tee (has BOM, spec, samples, comments, costing)
- **Expected**: Style deleted along with BOM and spec. Verify whether orphan samples/comments/costing are cleaned up.

---

## Demo Walkthrough (Suggested Order)

For a compelling demo, follow this sequence:

1. **Login as Admin** → Show dashboard overview (stats, pending approvals, season overview, sample tracker)
2. **Navigate to Styles** → Show list with various status tags. Use filters.
3. **Open Classic Crew Tee** (approved) → Walk through all tabs: General, Colors, BOM (6 sections), Spec (7 POMs), Samples (4 across rounds), Fit Comments (resolved + open), PP Comments (per-colour), Costing (2 competing quotes), Approval (full history), History (audit)
4. **Download Tech Pack** → Show PDF output
5. **Open Chino Short** (draft) → Show editing flow: General, add colour, edit BOM, add spec measurements
6. **Submit for Approval** → Show style status change to design_review
7. **Login as Production** → Show pending approvals for production role
8. **Open Hoodie** → Approve at production_review → show it moves to final_approval
9. **Login as Merchandiser** → Show final_approval in queue → Approve Jacket
10. **Open Blazer** (rejected) → Show rejection history → demonstrate resubmit
11. **Navigate to Fabrics/Trims/Artworks** → Show material libraries with test results
12. **Navigate to Vendors** → Show vendor list with allocations
13. **Login as Vendor** → Show vendor portal dashboard, allocated styles, cost quoting
14. **Show Bulk Import** → Download template, explain import flow
15. **Show Seasons** → Create/archive seasons, manage collections

---

## 23. Mills Library

### TC-23.1: View mills list
- **Steps**: Login as any role, go to `/mills`
- **Expected**: 3 seeded mills (Goldtex, Pacific, EuroWeave) listed.

### TC-23.2: Create mill (Designer)
- **Login as**: Designer
- **Steps**: Click "New Mill", fill millCode + companyName, save
- **Expected**: 200, mill appears in list.

### TC-23.3: Create mill (Merchandiser → 403)
- **Login as**: Merchandiser
- **Steps**: Attempt `POST /api/mills` with token
- **Expected**: 403 Forbidden.

### TC-23.4: Update mill (Designer)
- **Login as**: Designer
- **Steps**: Edit mill rating
- **Expected**: 200, change persists.

### TC-23.5: Delete mill — Admin only
- **Login as**: Designer → expect 403 on `DELETE /api/mills/:id`
- **Login as**: Admin → expect 200, mill removed.

---

## 24. Global Colors Library

### TC-24.1: View colors
- **Login as**: any role
- **Steps**: Go to `/colors`
- **Expected**: 16 seeded colors visible.

### TC-24.2: Create color (Merchandiser)
- **Login as**: Merchandiser
- **Steps**: New color {code: COL-TST, name: Test, hexCode: #ABCDEF, category: Neutrals}
- **Expected**: 200, color appears in list.

### TC-24.3: Create color (Designer → 403)
- **Login as**: Designer → 403.

### TC-24.4: Update color (Merchandiser)
- **Expected**: 200, status flips to `archived`.

### TC-24.5: Delete color — Admin only.

---

## 25. Season Costing Rollup & Export

### TC-25.1: View rollup
- **Login as**: Merchandiser
- **Steps**: Open SS26 → click "Costing" → land on `/seasons/:id/costing`
- **Expected**: Rollup table renders. Filter by vendor/status/margin works.

### TC-25.2: Export rollup — XLSX
- **Steps**: Click "Export XLSX"
- **Expected**: Browser downloads `.xlsx`. Open it; one row per scenario; columns include style, vendor, total, margin.

### TC-25.3: Export rollup — PDF
- **Steps**: Click "Export PDF"
- **Expected**: PDF download with same data.

### TC-25.4: Vendor cannot view rollup of competitor seasons
- **Login as**: Vendor1
- **Steps**: Hit `GET /api/seasons/:id/costing-rollup` directly
- **Expected (current)**: 200 returns full data — **F2 vendor scope bug**. File as bug.

---

## 26. Standalone Approvals Page (`/approvals`)

### TC-26.1: Designer sees only design+sample queues
- **Login as**: Designer
- **Steps**: Go to `/approvals`
- **Expected**: Rows for Dress (design_review) and any sample_review approvals. No final_approval rows.

### TC-26.2: Merchandiser sees only final+cost queues
- **Login as**: Merchandiser
- **Expected**: Jacket (final_approval) + Tee cost_review row.

### TC-26.3: Production sees only production+sample queues.

### TC-26.4: Bulk approve
- **Login as**: Designer
- **Steps**: Tick Dress design_review row, click "Bulk Approve"
- **Expected**: 200; summary `{approved: 1, failed: 0}`. Dress moves to production_review.

### TC-26.5: Bulk reject requires comment
- **Steps**: Tick row, click "Bulk Reject", leave comment empty, submit
- **Expected**: 400 from API and inline error in modal.

### TC-26.6: Bulk reject with comment
- **Steps**: Tick Dress row, comment "Try again", submit
- **Expected**: 200; Dress.status = rejected.

### TC-26.7: Row-level role gating
- **Login as**: Designer
- **Steps**: Look at the Jacket row (final_approval)
- **Expected**: Checkbox is disabled because `canApproveStage('final_approval','designer') === false`.

### TC-26.8: Viewer & Vendor — empty page
- **Login as**: Viewer or Vendor1
- **Steps**: Go to `/approvals`
- **Expected**: Empty list (`getPendingApprovals` returns `[]`).

---

## 27. Tech Pack Versioning

### TC-27.1: Publish version (Designer)
- **Login as**: Designer
- **Steps**: Open Chino Short → Tech Pack tab → "Publish"
- **Expected**: Version 1 appears with `status=active`.

### TC-27.2: Publish duplicate snapshot — 409 + force
- **Steps**: Click Publish again immediately
- **Expected**: 409 with message about identical contentHash. Modal offers "Force publish". Force creates v2 with same hash.

### TC-27.3: List versions
- **Endpoint**: `GET /api/styles/:id/techpack/versions`
- **Expected**: array sorted by version desc; previous active becomes `superseded`.

### TC-27.4: Get one version
- **Endpoint**: `GET /api/styles/:id/techpack/versions/1`
- **Expected**: snapshot payload + PDF URL.

### TC-27.5: Revoke — Admin only
- **Login as**: Designer → `PUT .../revoke` → 403.
- **Login as**: Admin → 200, status `revoked`.

### TC-27.6: Diff
- **Endpoint**: `GET /api/styles/:id/techpack/diff?from=1&to=2`
- **Expected**: structured diff payload.

### TC-27.7: Merchandiser/Production publish — UI vs API
- **API**: `POST .../publish` as Merchandiser → 200 (allowed by route).
- **UI**: Login as Merchandiser → Publish button is **hidden** (`canEdit()` is false). Bug F-UI: API and UI disagree.

### TC-27.8: Auxiliary docs
- **Steps**: `GET /api/styles/:id/summary-sheet` and `/spec-sheet`
- **Expected**: PDF stream returned for any authenticated role.

---

## 28. Costing Exports

### TC-28.1: Scenario XLSX
- **Endpoint**: `GET /api/costing/scenario/:id/export.xlsx`
- **Expected**: 200 application/vnd.openxmlformats… download.

### TC-28.2: Scenario PDF
- **Endpoint**: `GET /api/costing/scenario/:id/export.pdf`
- **Expected**: PDF download.

### TC-28.3: Compare XLSX
- **Endpoint**: `GET /api/costing/:styleId/compare/export.xlsx`
- **Expected**: workbook with one sheet per scenario.

### TC-28.4: Vendor exports own scenario only
- **Login as**: Vendor1
- **Steps**: Hit Vendor2's scenario id
- **Expected (current)**: 200 — F2 vendor scope bug.

---

## 29. Artwork Approval Workflow

### TC-29.1: Submit pending artwork (Designer)
- **Steps**: Open ART-PRT-001 (status=pending) → Submit for approval
- **Expected**: status → `design_review`; Approval record created.

### TC-29.2: Approve design_review (Designer)
- **Steps**: Approve
- **Expected**: status → `final_approval`.

### TC-29.3: Approve final_approval (Merchandiser)
- **Steps**: Approve
- **Expected**: status → `approved`; `approvedBy` set.

### TC-29.4: Reject artwork
- **Steps**: At any stage, reject with comment
- **Expected**: status → `rejected`; can resubmit.

### TC-29.5: Vendor-submitted artwork
- **Login as**: Vendor1
- **Steps**: Open ART-PRT-002 (vendor=Goldtex)
- **Expected**: vendor can see and upload files; cannot edit fields (UI), cannot delete.

### TC-29.6: Wrong-role approve
- **Login as**: Production
- **Steps**: Approve `design_review` artwork
- **Expected**: 403 (not in stageRoles).

### TC-29.7: Submit by viewer/vendor — F10 regression
- **Steps**: Login as Viewer, `POST /api/approvals/artwork/:id/submit`
- **Expected (current)**: 200. Bug — submit should be role-gated.

---

## 30. Additional Imports

### TC-30.1: Seasons template + import
- **Endpoint**: `GET /api/import/template/seasons` then `POST /api/import/seasons`
- **Expected**: template downloads; valid file imports new seasons; preview returns counts.

### TC-30.2: Colors import — same pattern.

### TC-30.3: Vendors import — same pattern.

### TC-30.4: Style images ZIP
- **Endpoint**: `POST /api/import/style-images` with a ZIP of `STYLENO_1.jpg`, `STYLENO_2.png`
- **Expected**: images attached to matching styles; mismatched files reported in errors.

### TC-30.5: Production / Viewer import — 403
- **Login as**: Production or Viewer → all import endpoints return 403.

---

## 31. Fabric Mill Sources (nested)

### TC-31.1: List sources
- **Endpoint**: `GET /api/fabrics/:fabricId/mill-sources`
- **Expected**: 4 seeded sources for `FAB-KNT-001` etc.

### TC-31.2: Create source (Designer)
- **Endpoint**: `POST /api/fabrics/:fabricId/mill-sources` with `{mill, price, moq, leadTimeDays}`
- **Expected**: 200, source linked to fabric.

### TC-31.3: Update source (Designer) — 200.

### TC-31.4: Delete source (Designer → 403, Admin → 200).

---

## 32. Notifications

### TC-32.1: Mention fan-out
- **Steps**: Login as Designer, post a fit comment with `@admin user` mention
- **Expected**: Admin's `GET /api/notifications` returns a new entry with `type=mention`, `entityType=FitComment`.

### TC-32.2: Reply notification
- **Steps**: Reply to an existing comment
- **Expected**: Original commenter receives `type=reply` notification.

### TC-32.3: Mark read
- **Endpoint**: `POST /api/notifications/:id/read`
- **Expected**: `read=true`, `readAt` set.

### TC-32.4: Mark all read
- **Endpoint**: `POST /api/notifications/read-all`
- **Expected**: all current user's unread → read.

### TC-32.5: Cross-user isolation
- **Steps**: User A's notifications never appear for User B.

---

## 33. Share Links

### TC-33.1: Create link
- **Login as**: Designer
- **Endpoint**: `POST /api/share` `{styleId, expiresAt}`
- **Expected**: returns `token`, `url`.

### TC-33.2: List links for style
- **Endpoint**: `GET /api/share/style/:styleId`
- **Expected**: array including new token.

### TC-33.3: Public download
- **Endpoint**: `GET /api/share/:token/techpack` (no auth)
- **Expected**: PDF download.

### TC-33.4: Revoke
- **Endpoint**: `PUT /api/share/:id/revoke`
- **Expected**: subsequent public download → 404 / 410.

### TC-33.5: Expiry (TTL)
- **Steps**: Create link with `expiresAt` in the past
- **Expected**: MongoDB TTL eventually deletes the doc; immediate access returns 404.

---

## 34. Auth Register — Privilege Escalation (F1)

### TC-34.1: Register as viewer (default)
- **Endpoint**: `POST /api/auth/register` `{name, email, password}` (no role)
- **Expected**: user created with role `viewer`.

### TC-34.2: Register as admin (BUG)
- **Endpoint**: same, with `role: 'admin'`
- **Expected (today)**: 201 with admin user — CONFIRMS F1.
- **After fix**: 403 / 400 (registration should never grant elevated roles).

---

## 35. Style `cancelled` status

### TC-35.1: Set status=cancelled via PUT
- **Login as**: Admin
- **Endpoint**: `PUT /api/styles/:id` `{status: 'cancelled'}`
- **Expected**: 200, persisted. Note this bypasses approval (related to F5).

### TC-35.2: Submit cancelled style for approval
- **Endpoint**: `POST /api/approvals/:styleId/submit`
- **Expected**: 400 — only draft/rejected can submit.

---

## 36. Sample-Review and Cost-Review completion

### TC-36.1: Approve sample_review (Production)
- **Steps**: Open Tee → Samples tab; an approval record exists for sample_review
- **Expected**: Production approves → approval.currentStage = `completed`. **Note**: Sample.status is NOT auto-updated (F9 — file as bug).

### TC-36.2: Approve cost_review (Merchandiser)
- **Steps**: Open Tee Costing tab → approval at cost_review
- **Expected**: Merchandiser approves → approval.currentStage = `completed`. CostingScenario.status NOT auto-updated (F9).

---

## 37. Submit-for-approval role gating (F10)

### TC-37.1: Viewer can submit (BUG)
- **Endpoint**: `POST /api/approvals/:styleId/submit` as viewer
- **Expected (today)**: 200, draft → design_review. After fix: 403.

### TC-37.2: Vendor can submit (BUG)
- **Same**, login as Vendor1, against any draft style.

---

## 38. State-machine bypass via PUT (F5)

### TC-38.1: Designer sets status=approved directly
- **Endpoint**: `PUT /api/styles/:id` `{status: 'approved'}`
- **Expected (today)**: 200, style flips to approved without an Approval record. After fix: 400 / status field stripped.

---

## 39. Vendor scoping (F2 / F3)

### TC-39.1: Vendor1 lists all styles
- **Endpoint**: `GET /api/styles` as Vendor1
- **Expected (today)**: returns every style including those with no allocation to Goldtex. After fix: only styles with active allocation.

### TC-39.2: Vendor1 reads Vendor2's artwork by id
- **Endpoint**: `GET /api/artworks/:id` for ART-EMB-002 (vendor=Pacific)
- **Expected (today)**: 200 with full artwork. After fix: 403 / 404.

### TC-39.3: Vendor1 lists samples globally — same gap.
### TC-39.4: Vendor1 reads any costing scenario — same gap.

---

## 40. Vendor login redirects to internal app (F4)

### TC-40.1: Vendor lands on `/`, not `/vendor`
- **Steps**: Login as Vendor1 in browser
- **Expected (today)**: navigates to `/` showing internal sidebar (Styles, Seasons, etc.). After fix: navigates to `/vendor`.

---

## 41. Health endpoint

### TC-41.1: Public health
- **Endpoint**: `GET /api/health`
- **Expected**: 200 `{status: 'ok'}`. No auth required. Use for deploy smoke tests.

---

## 42. Negative API shapes

### TC-42.1: Unknown route
- **Endpoint**: `GET /api/no-such-thing`
- **Expected**: 404 (Express default — see F6, no JSON body).

### TC-42.2: Malformed JSON
- **Endpoint**: `POST /api/styles` with body `not json`
- **Expected**: 400 from express.json parser; no stack trace leaked.

### TC-42.3: Missing JWT
- **Endpoint**: any `protect`-ed route without header
- **Expected**: 401 `{message: 'Not authorized, no token'}`.

### TC-42.4: Tampered JWT
- **Steps**: Flip a char in the token
- **Expected**: 401 `{message: 'Not authorized, token failed'}`.

### TC-42.5: Inactive user
- **Steps**: Admin sets viewer.isActive = false; viewer attempts any call
- **Expected**: 401 `{message: 'Not authorized, user inactive'}`.

---

## Appendix A — Per-Role Permission Matrix (server-enforced)

See [docs/AUDIT_REPORT.md §4](docs/AUDIT_REPORT.md) for the canonical matrix. Quick recap:

| Resource | admin | designer | merch | production | viewer | vendor |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Users CRUD | RW | – | – | – | – | – |
| Styles | RWD | RW (no D) | RW (no D, no images) | R | R | R (unscoped — F2) |
| BOM/Spec | RW | RW | R | R | R | R |
| Tech pack publish | ✓ | ✓ | ✓ (UI hidden) | ✓ (UI hidden) | – | – |
| Tech pack revoke | ✓ | – | – | – | – | – |
| Approvals (per stage) | all | design+sample | final+cost | prod+sample | – | – |
| Samples | RWD | RW | R | RW | R | C+image (no U) |
| Costing | RWD | R | RW | R | R | RW (own — F2) |
| Seasons / Colors / Vendors / Allocations | RWD | R | RW (no D) | R | R | R |
| Fabrics / Trims / Mills | RWD | RW (no D) | R | R | R | R |
| Artworks | RWD | RW (no D) | R | R | R | C+files (own) |
| Imports | ✓ | ✓ | ✓ | – | – | – |
| Notifications | own | own | own | own | own | own |
| Share links | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

R=read, W=write, D=delete, C=create.

## Appendix B — Sidebar Visibility per Role

| Menu item | admin | designer | merch | production | viewer | vendor |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ | (vendor portal only) |
| Styles | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Seasons | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Fabrics / Trims / Artworks / Colors | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Mills | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Vendors | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Approvals | ✓ | ✓ | ✓ | ✓ | ✓ (empty) | – |
| Import Data | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Users | ✓ | – | – | – | – | – |
| Vendor Portal: Dashboard, Styles, Artworks, Samples, Cost Quotes | – | – | – | – | – | ✓ |

(Note: F4 — vendor currently lands on the internal sidebar after login.)
