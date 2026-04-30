# LTD PLM - Product Lifecycle Management

A full-stack PLM system for managing garment styles, BOM, specifications, and multi-level approvals.

## Tech Stack

- **Frontend**: React 18 + Ant Design 5 + Vite
- **Backend**: Node.js + Express + Mongoose
- **Database**: MongoDB

## Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally (or update `MONGODB_URI` in `.env`)

### Install & Run

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install

# Start server (from server/)
npm run dev

# Start client (from client/)
npm run dev
```

- Client: http://localhost:3000 (or next available port)
- Server: http://localhost:5001

### Seed Data

```bash
cd server && npm run seed
```

For seeding the shared dev database (with a production-safety guard that
refuses to run if `MONGODB_URI` looks like a production host):

```bash
cd server && npm run seed:dev          # interactive confirm
cd server && npm run seed:dev -- --yes # skip prompt (CI)
```

### Image / Sketch Uploads (S3)

Uploaded style images, spec sketches, sample photos, and artwork files are
written to S3 via `server/middleware/upload.js` when `S3_BUCKET` is set in
`.env`. The middleware writes objects with `Content-Type` auto-detected and
a long `Cache-Control` so the client can render them via `<img src={url}>`.

For the client to render images directly from `<img src="https://<bucket>...">`
the bucket must allow public reads. The current shared bucket uses
`ObjectOwnership = BucketOwnerEnforced` (ACLs disabled) plus a bucket policy
that grants `s3:GetObject` to `Principal: "*"`. Required configuration:

1. **Public Access Block**: all four flags should be `false`
   (`BlockPublicAcls`, `IgnorePublicAcls`, `BlockPublicPolicy`,
   `RestrictPublicBuckets`).
2. **Bucket policy**:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "PublicReadGetObject",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::<bucket>/*"
       }
     ]
   }
   ```

3. **Do not pass `acl` when `ObjectOwnership = BucketOwnerEnforced`** — it
   raises `AccessControlListNotSupported` and fails the upload. The bucket
   policy above provides public read access without per-object ACLs.

### Default Admin Login
- Email: admin@ltdplm.com
- Password: admin123

## Roles
- **Admin** - Full access
- **Designer** - Create/edit styles, submit for approval
- **Merchandiser** - Pricing, final approval
- **Production** - Production review, BOM/specs
- **Viewer** - Read-only access
