# Style / SKU Management Documentation

## Table of Contents

1. [Style Data Model Overview](#1-style-data-model-overview)
2. [Role-Based Access Matrix](#2-role-based-access-matrix)
3. [Style Lifecycle and Approval Workflow](#3-style-lifecycle-and-approval-workflow)
4. [SKU Management](#4-sku-management)
5. [Role-Specific Workflow Narratives](#5-role-specific-workflow-narratives)
6. [End-to-End Data Flow](#6-end-to-end-data-flow)

---

## 1. Style Data Model Overview

A **Style** is the core product entity in the PLM system. Each style represents a single garment design and carries all product identity, classification, sizing, colour, and pricing data.

### 1.1 Style Fields

| Group | Fields | Notes |
|-------|--------|-------|
| **Identity** | `styleNo` (unique), `designNo`, `brand`, `label` | `styleNo` follows the nomenclature pattern (see Section 4) |
| **Description** | `description`, `story`, `license` | Free-text product narrative |
| **Classification** | `category`, `subCategory`, `type`, `subType`, `gender`, `department` | Hierarchical product taxonomy |
| **Season / Collection** | `season` (ref to Season), `collection` | Links the style to a seasonal line |
| **Commercial** | `costCenter`, `sellPrice`, `retailPrice`, `altRetailPrice`, `tariff` | Pricing and duty classification |
| **Sizing** | `sizeScaleName`, `sizes[]` | e.g. sizeScaleName = "US Mens", sizes = ["S","M","L","XL"] |
| **Colours** | `colours[]` (embedded) | Each colour has `name`, `hexCode`, `pantoneRef`, `labDipStatus` |
| **Images** | `images[]` | Each with `url` and `isPrimary` flag |
| **Status** | `status` | Lifecycle state (see Section 3) |
| **Audit** | `createdBy`, `updatedBy`, `createdAt`, `updatedAt` | Automatic timestamps + audit log plugin |

### 1.2 Colour (Embedded Sub-document)

Each style can have multiple colourways. A colour entry contains:

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | Colour name (e.g. "Navy", "Dusty Rose") |
| `hexCode` | String | Hex colour code for UI display |
| `pantoneRef` | String | Pantone reference for production matching |
| `labDipStatus` | Enum | `pending` / `submitted` / `approved` / `rejected` |

### 1.3 Linked Entities

Each style has one-to-one or one-to-many relationships with several supporting entities:

```mermaid
erDiagram
    Style ||--|| BOM : "has one"
    Style ||--|| Specification : "has one"
    Style ||--o{ CostingScenario : "has many"
    Style ||--o{ Sample : "has many"
    Style }o--|| Season : "belongs to"
    Style }o--o{ VendorAllocation : "allocated via"
    Style ||--o| Approval : "tracked by"
    BOM ||--|{ BOMSection : "contains"
    BOMSection ||--|{ BOMItem : "contains"
    BOMItem ||--o{ ColorwayValue : "per colour"
    Season ||--o{ Collection : "contains"
```

**Bill of Materials (BOM)** -- One BOM per style, organized into sections (`Fabric`, `Trim`, `Branding`, `Labels`, `Packaging`, `Make`). Each BOM item can reference a Fabric, Trim, or Artwork from the library, and tracks per-colour material variations via `colorwayValues`.

**Specification** -- One spec per style, containing measurement data (Point of Measure x Size grid with tolerances) and technical sketches.

**Costing Scenario** -- Multiple scenarios per style, each optionally tied to a vendor. Contains line items (derived from BOM), labour/overhead/freight/duty costs, and computed FOB/landed/margin figures. Statuses: `draft`, `submitted`, `selected`, `rejected`.

**Sample** -- Multiple samples per style, typed as `fit`, `size_set`, `pp`, `top_of_production`, or `shipment`. Each sample tracks round number, status (`requested` / `submitted` / `in_review` / `approved` / `rejected`), dates, images, and review notes.

**Vendor Allocation** -- Links a vendor to specific styles within a season/collection. Statuses: `proposed`, `confirmed`, `completed`.

**Season** -- Defines a seasonal line (e.g. SS26, AW26) with `code`, `name`, `year`, `seasonType` (SS/AW/Resort/Pre-Fall/Cruise), date range, status (`planning`/`active`/`archived`), and embedded collections.

---

## 2. Role-Based Access Matrix

The system has six roles: **Admin**, **Designer**, **Merchandiser**, **Production**, **Viewer**, and **Vendor**.

### 2.1 Style Operations

| Operation | Admin | Designer | Merchandiser | Production | Viewer | Vendor |
|-----------|:-----:|:--------:|:------------:|:----------:|:------:|:------:|
| View style list | Y | Y | Y | Y | Y | Y (own allocations) |
| View style detail | Y | Y | Y | Y | Y | Y (own allocations) |
| Create style | Y | Y | - | - | - | - |
| Update style | Y | Y | Y | - | - | - |
| Delete style | Y | - | - | - | - | - |
| Upload / delete images | Y | Y | - | - | - | - |
| Export tech pack (PDF) | Y | Y | Y | Y | Y | - |

### 2.2 BOM and Specification

| Operation | Admin | Designer | Merchandiser | Production | Viewer | Vendor |
|-----------|:-----:|:--------:|:------------:|:----------:|:------:|:------:|
| View BOM | Y | Y | Y | Y | Y | Y |
| Update BOM | Y | Y | - | - | - | - |
| View specification | Y | Y | Y | Y | Y | Y |
| Update specification | Y | Y | - | - | - | - |
| Upload / delete sketches | Y | Y | - | - | - | - |

### 2.3 Samples

| Operation | Admin | Designer | Production | Vendor | Merchandiser | Viewer |
|-----------|:-----:|:--------:|:----------:|:------:|:------------:|:------:|
| View samples | Y | Y | Y | Y | Y | Y |
| Create sample | Y | Y | Y | Y | - | - |
| Update sample | Y | Y | Y | - | - | - |
| Delete sample | Y | - | - | - | - | - |
| Upload sample images | Y | Y | Y | Y | - | - |

### 2.4 Costing

| Operation | Admin | Merchandiser | Vendor | Designer | Production | Viewer |
|-----------|:-----:|:------------:|:------:|:--------:|:----------:|:------:|
| View scenarios / compare | Y | Y | Y | Y | Y | Y |
| Generate from BOM | Y | Y | - | - | - | - |
| Create scenario | Y | Y | Y | - | - | - |
| Update scenario | Y | Y | Y | - | - | - |

### 2.5 Vendor Allocations

| Operation | Admin | Merchandiser | Designer | Production | Viewer | Vendor |
|-----------|:-----:|:------------:|:--------:|:----------:|:------:|:------:|
| View allocations | Y | Y | Y | Y | Y | Y |
| Create allocation | Y | Y | - | - | - | - |
| Update allocation | Y | Y | - | - | - | - |
| Delete allocation | Y | - | - | - | - | - |

### 2.6 Approval Workflow

| Approval Stage | Who Can Approve / Reject |
|----------------|--------------------------|
| Design Review | Admin, Designer |
| Production Review | Admin, Production |
| Final Approval | Admin, Merchandiser |
| Sample Review | Admin, Designer, Production |
| Cost Review | Admin, Merchandiser |

### 2.7 Pending Approvals Visibility

Each role sees a filtered set of pending items on their dashboard:

| Role | Sees Pending Items For |
|------|------------------------|
| Admin | Design Review, Production Review, Final Approval, Sample Review, Cost Review |
| Designer | Design Review, Sample Review |
| Production | Production Review, Sample Review |
| Merchandiser | Final Approval, Cost Review |
| Viewer | None |
| Vendor | None |

---

## 3. Style Lifecycle and Approval Workflow

### 3.1 Status Lifecycle

A style moves through the following statuses:

```
draft -> design_review -> production_review -> final_approval -> approved
                                                                   |
                                   rejected <--- (any review stage rejects)
                                      |
                                   draft (re-submit restarts from design_review)
```

Additionally, a style can be set to `cancelled` outside the approval flow.

### 3.2 Approval Workflow Diagram

```mermaid
flowchart TD
    Draft["Draft"]
    DesignReview["Design Review"]
    ProductionReview["Production Review"]
    FinalApproval["Final Approval"]
    Approved["Approved"]
    Rejected["Rejected"]

    Draft -->|"Submit for approval"| DesignReview
    DesignReview -->|"Approve (Admin / Designer)"| ProductionReview
    DesignReview -->|"Reject (Admin / Designer)"| Rejected
    ProductionReview -->|"Approve (Admin / Production)"| FinalApproval
    ProductionReview -->|"Reject (Admin / Production)"| Rejected
    FinalApproval -->|"Approve (Admin / Merchandiser)"| Approved
    FinalApproval -->|"Reject (Admin / Merchandiser)"| Rejected
    Rejected -->|"Re-submit (Admin / Designer)"| DesignReview
```

### 3.3 Approval Mechanics

- **Submit**: Only styles in `draft` or `rejected` status can be submitted. Submission creates (or resets) an `Approval` record with `currentStage = design_review` and logs the action in the approval history.
- **Approve**: The current stage's allowed roles approve the style, advancing it to the next stage. When the final stage (`final_approval`) is approved, the style status becomes `approved`.
- **Reject**: A rejection at any stage resets the style to `rejected` status and moves the approval back to `design_review` (the first stage). The rejection comment is recorded in the approval history.
- **History**: Every submit, approve, and reject action is logged with the user, timestamp, stage, and comment.

### 3.4 Related Approval Types

Beyond the style approval, two additional approval types share the same mechanism:

| Type | Stages | Approvers |
|------|--------|-----------|
| **Sample** | sample_review -> completed | Admin, Designer, Production |
| **Costing** | cost_review -> completed | Admin, Merchandiser |

These do not change the style's `status` field; they track their own completion independently.

---

## 4. SKU Management

### 4.1 Current State

The system does **not** have a dedicated SKU entity or SKU code generator. Product identity is structured as:

```
Style (styleNo) + Colour (colour._id / name) + Size (sizes[] entry)
```

Each unique combination of style + colour + size represents what would traditionally be called a SKU. This information is distributed across the Style document rather than materialized as separate records.

### 4.2 Style Number Nomenclature

Style numbers follow a configurable naming convention defined in the nomenclature utility:

| Entity | Pattern | Example |
|--------|---------|---------|
| Style No | `Brand-SeasonCode-Category-Serial` | `L10AW26-TSHRT-001` |
| Fabric ID | `FAB-Construction-Serial` | `FAB-KNT-001` |
| Trim ID | `TRM-Type-Serial` | `TRM-ZIP-001` |
| Artwork ID | `ART-Type-Serial` | `ART-LBL-001` |
| Vendor Code | `VND-Serial` | `VND-0001` |

These patterns can be overridden at the database level via the `NomenclatureConfig` collection.

### 4.3 Colour-Level Tracking

Each colourway on a style has its own **lab dip status** lifecycle:

```mermaid
flowchart LR
    Pending["Pending"] --> Submitted["Submitted"]
    Submitted --> LabApproved["Approved"]
    Submitted --> LabRejected["Rejected"]
    LabRejected --> Submitted
```

BOM items also track **per-colour material assignments** through `colorwayValues`, allowing different fabric/trim selections per colourway (e.g. different thread colours, different lining fabrics per colourway).

### 4.4 How SKU Variants Are Managed Today

| Dimension | Where It Lives | How It Is Used |
|-----------|---------------|----------------|
| **Style** | `Style.styleNo` | Primary product identity across the system |
| **Colour** | `Style.colours[]` | Each colour has its own lab dip approval, BOM material overrides, and costing overrides |
| **Size** | `Style.sizes[]` | Drives the measurement spec grid (POM x Size); size range for the style |
| **BOM per colour** | `BOM.sections[].items[].colorwayValues[]` | Per-colour material reference and swatch |
| **Costing per colour** | `CostingScenario.lineItems[].colorwayOverrides[]` | Per-colour cost overrides when materials differ |

---

## 5. Role-Specific Workflow Narratives

### 5.1 Admin

The Admin has unrestricted access across the entire system.

**Day-to-day responsibilities:**
- Manage user accounts (create, update, activate/deactivate)
- Oversee all styles across seasons and collections
- Act as a fallback approver at every approval stage (design review, production review, final approval)
- Delete styles, samples, and vendor allocations when needed
- Configure system-level settings (nomenclature patterns, seasons)
- Monitor audit logs and approval history

**Typical flow:**
1. Review the pending approvals dashboard (sees all approval types)
2. Approve or reject items that are stuck or need escalation
3. Manage user access and role assignments
4. Intervene in any workflow as a super-user

---

### 5.2 Designer

The Designer is the primary creator and owner of style development.

**Day-to-day responsibilities:**
- Create new styles with all product attributes
- Upload design images and technical sketches
- Build and maintain the Bill of Materials (BOM)
- Define measurement specifications with tolerances
- Manage colourways and lab dip tracking
- Submit styles for approval
- Approve or reject at the Design Review stage

**Typical flow:**
1. Create a new style in `draft` status, filling in identity, classification, season, sizing, and colours
2. Upload design images (front, back, detail shots)
3. Build the BOM -- add fabric, trim, branding, labels, and packaging items with per-colour assignments
4. Define the specification -- add points of measure, fill in the size/measurement grid, upload technical sketches
5. Review the style for completeness
6. Submit the style for approval (moves to `design_review`)
7. Review incoming styles at the Design Review stage -- approve to move forward or reject with comments
8. Participate in Sample Review when samples arrive

---

### 5.3 Merchandiser

The Merchandiser manages the commercial and vendor aspects of the product.

**Day-to-day responsibilities:**
- Create and manage seasons and collections
- Set up and manage vendor relationships and allocations
- Update commercial fields on styles (pricing, cost center, tariff)
- Generate and manage costing scenarios
- Give final approval on styles before they move to production

**Typical flow:**
1. Set up a new season with collections, dates, and status
2. Create vendor allocations -- assign specific styles to vendors for a season/collection
3. Generate costing scenarios from the BOM for allocated styles
4. Review vendor-submitted cost quotes, compare scenarios side-by-side
5. Update style pricing (sell price, retail price) based on costing analysis
6. Approve styles at the Final Approval stage
7. Review and approve costing at the Cost Review stage

---

### 5.4 Production

The Production role focuses on manufacturability and sample management.

**Day-to-day responsibilities:**
- Review styles at the Production Review stage for manufacturing feasibility
- Create and track samples through the sampling lifecycle
- Update sample statuses as they move through rounds
- Provide production-related feedback via comments
- Participate in Sample Review approvals

**Typical flow:**
1. Check the pending approvals dashboard for styles in Production Review
2. Review BOM, specifications, and images for manufacturing feasibility
3. Approve the style to move to Final Approval, or reject with production concerns
4. Create sample requests (fit, size set, PP, TOP, shipment)
5. Update sample records as physical samples are received and reviewed
6. Upload sample images for review by the team
7. Approve or reject samples at the Sample Review stage

---

### 5.5 Vendor

The Vendor has a separate, restricted portal for interacting with assigned styles.

**Day-to-day responsibilities:**
- View styles that are allocated to them via vendor allocations
- Submit costing scenarios with pricing details
- Create samples and upload sample images
- Track the status of their cost quotes and samples

**Typical flow:**
1. Log in to the vendor portal (separate UI at `/vendor`)
2. View the list of styles allocated to them for the current season
3. Review style details, BOM, and specifications
4. Create a costing scenario with line-item pricing, labour, overhead, freight, and duty
5. Submit the costing scenario for merchandiser review
6. Create sample records when physical samples are ready
7. Upload sample images for internal team review

**Access boundaries:**
- Cannot create, edit, or delete styles
- Cannot modify BOM or specifications
- Cannot approve or reject at any workflow stage
- Cannot see the pending approvals dashboard
- Cannot manage other vendors or allocations

---

### 5.6 Viewer

The Viewer is a read-only role for stakeholders who need visibility without edit access.

**Day-to-day responsibilities:**
- Browse styles, view details, images, BOM, specs, samples, and costing
- Monitor style statuses and approval progress
- Export tech packs for reference

**Access boundaries:**
- Cannot create, update, or delete any records
- Cannot submit, approve, or reject at any stage
- No pending approvals visibility

---

## 6. End-to-End Data Flow

### 6.1 Complete Style Lifecycle

The following diagram shows the full journey of a style from creation to production-ready status, including all linked workflows:

```mermaid
flowchart TD
    subgraph creation ["1. Style Creation (Designer)"]
        CreateStyle["Create Style (draft)"]
        AddColours["Add Colourways"]
        UploadImages["Upload Design Images"]
        CreateStyle --> AddColours --> UploadImages
    end

    subgraph development ["2. Style Development (Designer)"]
        BuildBOM["Build BOM (Fabric, Trim, Branding, Labels, Packaging)"]
        ColourwayBOM["Assign Per-Colour Materials"]
        BuildSpec["Define Specifications (POM x Size)"]
        UploadSketches["Upload Technical Sketches"]
        BuildBOM --> ColourwayBOM
        BuildSpec --> UploadSketches
    end

    subgraph approvalFlow ["3. Approval Workflow"]
        Submit["Submit for Approval"]
        DR["Design Review (Admin/Designer)"]
        PR["Production Review (Admin/Production)"]
        FA["Final Approval (Admin/Merchandiser)"]
        StyleApproved["Style Approved"]
        Submit --> DR --> PR --> FA --> StyleApproved
    end

    subgraph vendorFlow ["4. Vendor Management (Merchandiser)"]
        SetupSeason["Create Season + Collections"]
        AllocateVendor["Allocate Styles to Vendors"]
        SetupSeason --> AllocateVendor
    end

    subgraph costingFlow ["5. Costing (Merchandiser + Vendor)"]
        GenerateCost["Generate Costing from BOM"]
        VendorQuote["Vendor Submits Cost Scenario"]
        CompareCosts["Compare Scenarios"]
        CostReview["Cost Review Approval"]
        GenerateCost --> CompareCosts
        VendorQuote --> CompareCosts
        CompareCosts --> CostReview
    end

    subgraph samplingFlow ["6. Sampling (Production + Vendor)"]
        FitSample["Fit Sample"]
        SizeSet["Size Set Sample"]
        PPSample["PP Sample"]
        TOPSample["Top of Production"]
        ShipmentSample["Shipment Sample"]
        SampleReview["Sample Review Approval"]
        FitSample --> SizeSet --> PPSample --> TOPSample --> ShipmentSample
        PPSample --> SampleReview
    end

    subgraph labDip ["7. Lab Dip (parallel)"]
        LabSubmit["Submit Lab Dips"]
        LabApprove["Approve Lab Dips"]
        LabSubmit --> LabApprove
    end

    creation --> development
    development --> approvalFlow
    development --> vendorFlow
    vendorFlow --> costingFlow
    StyleApproved --> samplingFlow
    AddColours --> labDip
```

### 6.2 Step-by-Step Narrative

**Phase 1 -- Style Creation**
A Designer creates a new style in `draft` status. They fill in the style number (following nomenclature conventions), product classification, season/collection assignment, size range, and colourways. Design images are uploaded.

**Phase 2 -- Style Development**
The Designer builds the BOM by adding materials from the Fabric, Trim, and Artwork libraries, organized into sections. Per-colour material assignments are set through colorway values. The measurement specification is defined with points of measure across the size range, including tolerances. Technical sketches are uploaded.

**Phase 3 -- Lab Dip Management (Parallel)**
As colourways are defined, lab dip requests can be tracked. Each colour moves through `pending` -> `submitted` -> `approved`/`rejected`. Rejected lab dips are re-submitted until approved.

**Phase 4 -- Approval Workflow**
The Designer submits the style for approval. It passes through three gates:
1. **Design Review** -- Admin or Designer approves the design integrity
2. **Production Review** -- Admin or Production approves manufacturing feasibility
3. **Final Approval** -- Admin or Merchandiser approves commercial viability

A rejection at any gate sends the style back to `rejected` status for revision.

**Phase 5 -- Vendor Management**
The Merchandiser sets up the season and collections, then creates vendor allocations to assign specific styles to factories.

**Phase 6 -- Costing**
The Merchandiser generates a costing scaffold from the BOM. Allocated vendors submit their own costing scenarios with pricing. The Merchandiser compares scenarios side-by-side and selects the best option. A Cost Review approval can be triggered for sign-off.

**Phase 7 -- Sampling**
Once approved, the style enters the sampling phase. Samples progress through rounds:
1. **Fit Sample** -- initial fit check
2. **Size Set** -- full size range validation
3. **PP Sample** -- pre-production sample (triggers Sample Review approval)
4. **Top of Production** -- early production run check
5. **Shipment Sample** -- final production verification

Each sample tracks status, round number, images, and reviewer comments.

### 6.3 Data Relationships Summary

```
Season
  └── Collection
        └── Style (styleNo, status, sizes[], colours[])
              ├── BOM (sections[] -> items[] -> colorwayValues[])
              ├── Specification (measurements[], sketches[])
              ├── CostingScenario[] (lineItems[], per-vendor)
              ├── Sample[] (fit/size_set/pp/top/shipment, per-round)
              ├── Approval (style/sample/costing workflows)
              └── VendorAllocation (vendor assignment)
```

---

*This document reflects the current implementation of the LTD-PLM system. Style numbers serve as the primary product identifier, with colour and size variants managed as embedded data within each style rather than as separate SKU records.*
