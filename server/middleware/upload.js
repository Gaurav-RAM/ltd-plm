const multer = require('multer');
const path = require('path');

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|svg/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype.split('/')[1]);
  if (extOk || mimeOk) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

function resolvePrefix(req) {
  const url = req.originalUrl || '';
  if (url.includes('/styles')) return 'styles/';
  if (url.includes('/specifications')) return 'specifications/';
  if (url.includes('/samples')) return 'samples/';
  if (url.includes('/artworks')) return 'artworks/';
  if (url.includes('/fabrics')) return 'fabrics/';
  if (url.includes('/trims')) return 'trims/';
  if (url.includes('/import')) return 'imports/';
  return 'uploads/';
}

let storage;

if (process.env.S3_BUCKET) {
  const { S3Client } = require('@aws-sdk/client-s3');
  const multerS3 = require('multer-s3');
  const s3 = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });

  // NOTE: We deliberately do NOT set `acl` here. The shared dev/prod bucket
  // uses Object Ownership = `BucketOwnerEnforced`, which disables ACLs
  // entirely (passing any ACL causes `AccessControlListNotSupported` and
  // fails the upload). Public read access is provided by the bucket policy
  // (`s3:GetObject` for `Principal: "*"`) instead. See README "Image /
  // Sketch Uploads" for the bucket prerequisites.
  storage = multerS3({
    s3,
    bucket: process.env.S3_BUCKET,
    contentType: multerS3.AUTO_CONTENT_TYPE,
    cacheControl: 'public, max-age=31536000',
    key: (req, file, cb) => {
      const prefix = resolvePrefix(req);
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
    },
  });
} else {
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '..', 'uploads'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  });
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = upload;
