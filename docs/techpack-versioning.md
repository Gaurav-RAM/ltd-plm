# Versioned Tech Packs

## What this provides

- **Immutable snapshots.** Every publish writes a `TechPackVersion` holding a frozen copy of the Style, BOM, Specification, Samples, Comments and resolved Fabric/Trim/Artwork records. The working copies can continue to evolve without changing any published PDF.
- **Content-addressed.** Each snapshot has a `contentHash` (sha256 of a canonicalized JSON). Re-publishing without changes is refused (use "Force publish" to override).
- **Pre-rendered PDFs.** PDFs are rendered once at publish time and cached to S3 (or local `uploads/techpacks/` when `S3_BUCKET` is unset). Download requests stream from the cache; on miss they re-render deterministically from the snapshot and then backfill the cache.
- **Pinned references.** Share links and each approval history entry store the exact `TechPackVersion` the vendor or reviewer saw.
- **Draft watermark.** The working copy can still be downloaded (`?draft=true` or the "Draft" option in the UI), but every page is stamped `DRAFT`.
- **Image durability.** At publish time, referenced images (style primary, spec sketches, fabric/trim reference, artwork files) are copied into `techpacks/{styleId}/v{n}/assets/` and the snapshot URLs are rewritten, so deleting a source image in the material library never breaks a historical PDF. Disable with `TECHPACK_COPY_ASSETS=false`.

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/api/styles/:id/techpack/publish` | admin, designer, merchandiser, production |
| `GET` | `/api/styles/:id/techpack/versions` | list (`?includeRevoked=true` to include revoked) |
| `GET` | `/api/styles/:id/techpack/versions/:version` | metadata (`?full=true` to include snapshot body) |
| `PUT` | `/api/styles/:id/techpack/versions/:version/revoke` | admin |
| `GET` | `/api/styles/:id/techpack/diff?from=A&to=B` | JSON diff per section |
| `GET` | `/api/styles/:id/techpack?version=N` | stream v`N` PDF |
| `GET` | `/api/styles/:id/techpack?draft=true` | watermarked live snapshot |
| `GET` | `/api/styles/:id/techpack` | latest active version; falls back to watermarked draft when none exists |

## Data model

`server/models/TechPackVersion.js`:

- `{ style, version }` unique per style (monotonic).
- `status`: `active | superseded | revoked`.
- `reason`: `manual | submit_review | share | approval | production_release`.
- `pdf.storageKey`, `pdf.sha256`, `pdf.sizeBytes` filled in after cache write.

Share link (`server/models/ShareLink.js`) now carries `techPackVersion`. Approval history entries (`server/models/Approval.js`) carry `techPackVersion` + `techPackVersionNumber` so the UI can link to "View tech pack as submitted".

## S3 layout & retention

All objects live under the bucket configured in `S3_BUCKET` with region `AWS_REGION` (default `ap-southeast-2`).

```
techpacks/
  {styleId}/
    v{N}.pdf                   ← rendered tech pack
    v{N}/assets/<sha>.<ext>    ← copies of referenced images
```

Recommended lifecycle rules:

- `techpacks/*` — keep **indefinitely**. They are the historical record for every vendor/reviewer interaction.
- Optional: transition objects older than 180 days to S3 Standard-IA for cost savings.
- Do **not** add an expiry rule. Revocation is metadata-only (`status: 'revoked'`), not a deletion.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `S3_BUCKET` | Enables S3 storage; when unset, PDFs and asset copies fall back to `uploads/techpacks/` on local disk. |
| `AWS_REGION` | Region for the S3 client (default `ap-southeast-2`). |
| `TECHPACK_COPY_ASSETS` | Set to `false` to skip per-version asset copying. |
| `SKIP_TECHPACK_RENDER_ON_PUBLISH` | Set to `true` during bulk operations (e.g. backfills) to skip PDF rendering; the PDF will be rendered lazily on the first download. |

## Backfill

Run once against an existing database to create a `v1` for every style with a BOM or Specification, and re-link active share links:

```bash
# only snapshot, no PDF render (fast)
node server/utils/backfillTechPackV1.js

# also render + upload the PDF for each created version
BACKFILL_RENDER=true node server/utils/backfillTechPackV1.js

# process only the first 20 styles for a smoke test
BACKFILL_LIMIT=20 node server/utils/backfillTechPackV1.js
```

`BACKFILL_USER_ID` overrides the default (first admin user) as the "published by" on created versions.

## UI integration

- **Style → Tech Pack tab.** Lists every version with publisher, reason, round, status, PDF-cache indicator, actions (download / copy share link / revoke). Includes a "Compare versions" button that opens a side-by-side diff modal, a "Show revoked" toggle, and a "Publish Tech Pack" button gated by role.
- **Download / Share modal.** The Version dropdown now lists every published version plus a clearly labeled "Draft (watermarked)" option; the Round selector is disabled when a specific version is selected (rounds are already frozen in the snapshot).
- **Approval tab & Audit history.** Each history entry that references a submitted tech pack shows a "View tech pack as submitted (vN)" link that streams the pinned version PDF.

## Out of scope

- Versioning of other artifacts (costing sheet, summary sheet, spec sheet).
- Rewriting the working-copy schemas (Style / BOM / Specification).
- 3D viewer snapshots (CLO/Browzwear).
