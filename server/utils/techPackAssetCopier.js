const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

let s3Client = null;
let CopyObjectCommand = null;
let HeadObjectCommand = null;
let PutObjectCommand = null;

if (process.env.S3_BUCKET) {
  const sdk = require('@aws-sdk/client-s3');
  s3Client = new sdk.S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
  CopyObjectCommand = sdk.CopyObjectCommand;
  HeadObjectCommand = sdk.HeadObjectCommand;
  PutObjectCommand = sdk.PutObjectCommand;
}

const LOCAL_UPLOADS_ROOT = path.join(__dirname, '..');
const LOCAL_TECHPACK_ROOT = path.join(__dirname, '..', 'uploads', 'techpacks');

function extensionFromUrl(url) {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `http://x${url}`);
    const ext = path.extname(parsed.pathname);
    return ext || '';
  } catch {
    return path.extname(url) || '';
  }
}

function hashAsset(url) {
  return crypto.createHash('sha1').update(String(url)).digest('hex').slice(0, 16);
}

function extractS3Key(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.host;
    if (!host.includes('amazonaws.com') && !host.includes(process.env.S3_BUCKET || '__nope__')) return null;
    return parsed.pathname.startsWith('/') ? decodeURIComponent(parsed.pathname.slice(1)) : null;
  } catch {
    return null;
  }
}

async function copyOneAsset({ url, styleId, version, cache }) {
  if (!url || typeof url !== 'string') return url;
  if (cache.has(url)) return cache.get(url);

  const ext = extensionFromUrl(url) || '.bin';
  const assetName = `${hashAsset(url)}${ext}`;
  const destKey = `techpacks/${styleId}/v${version}/assets/${assetName}`;

  if (s3Client && process.env.S3_BUCKET) {
    const existingKey = extractS3Key(url);
    try {
      try {
        await s3Client.send(new HeadObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: destKey,
        }));
      } catch (err) {
        if (existingKey) {
          await s3Client.send(new CopyObjectCommand({
            Bucket: process.env.S3_BUCKET,
            CopySource: `${process.env.S3_BUCKET}/${encodeURIComponent(existingKey)}`.replace(/%2F/gi, '/'),
            Key: destKey,
            MetadataDirective: 'COPY',
          }));
        } else if (url.startsWith('http')) {
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`fetch ${url} → ${resp.status}`);
          const buf = Buffer.from(await resp.arrayBuffer());
          await s3Client.send(new PutObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: destKey,
            Body: buf,
            ContentType: resp.headers.get('content-type') || 'application/octet-stream',
          }));
        } else if (url.startsWith('/uploads/')) {
          const src = path.join(LOCAL_UPLOADS_ROOT, url.replace(/^\//, ''));
          if (fs.existsSync(src)) {
            const buf = fs.readFileSync(src);
            await s3Client.send(new PutObjectCommand({
              Bucket: process.env.S3_BUCKET,
              Key: destKey,
              Body: buf,
            }));
          } else {
            cache.set(url, url);
            return url;
          }
        } else {
          cache.set(url, url);
          return url;
        }
      }
      const newUrl = `https://${process.env.S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-southeast-2'}.amazonaws.com/${destKey}`;
      cache.set(url, newUrl);
      return newUrl;
    } catch (err) {
      console.error('[techPackAssetCopier] S3 copy failed for', url, err.message);
      cache.set(url, url);
      return url;
    }
  }

  try {
    const destDir = path.join(LOCAL_TECHPACK_ROOT, String(styleId), `v${version}`, 'assets');
    const destPath = path.join(destDir, assetName);
    if (fs.existsSync(destPath)) {
      const newUrl = `/uploads/techpacks/${styleId}/v${version}/assets/${assetName}`;
      cache.set(url, newUrl);
      return newUrl;
    }
    await fs.promises.mkdir(destDir, { recursive: true });
    if (url.startsWith('/uploads/')) {
      const src = path.join(LOCAL_UPLOADS_ROOT, url.replace(/^\//, ''));
      if (!fs.existsSync(src)) { cache.set(url, url); return url; }
      await fs.promises.copyFile(src, destPath);
    } else if (url.startsWith('http')) {
      const resp = await fetch(url);
      if (!resp.ok) { cache.set(url, url); return url; }
      const buf = Buffer.from(await resp.arrayBuffer());
      await fs.promises.writeFile(destPath, buf);
    } else {
      cache.set(url, url);
      return url;
    }
    const newUrl = `/uploads/techpacks/${styleId}/v${version}/assets/${assetName}`;
    cache.set(url, newUrl);
    return newUrl;
  } catch (err) {
    console.error('[techPackAssetCopier] local copy failed for', url, err.message);
    cache.set(url, url);
    return url;
  }
}

async function copyReferencedAssets(snapshot, styleId, version) {
  if (!snapshot || process.env.TECHPACK_COPY_ASSETS === 'false') return snapshot;
  const cache = new Map();

  const ensure = async (url) => copyOneAsset({ url, styleId, version, cache });

  const mapImages = async (arr) => {
    if (!Array.isArray(arr)) return;
    for (const img of arr) {
      if (img?.url) img.url = await ensure(img.url);
    }
  };

  if (snapshot.style?.images) await mapImages(snapshot.style.images);

  if (snapshot.specification?.sketches) await mapImages(snapshot.specification.sketches);

  for (const f of snapshot.resolvedFabrics || []) {
    if (f?.referenceImage) f.referenceImage = await ensure(f.referenceImage);
  }
  for (const t of snapshot.resolvedTrims || []) {
    if (t?.referenceImage) t.referenceImage = await ensure(t.referenceImage);
  }
  for (const a of snapshot.resolvedArtworks || []) {
    if (Array.isArray(a?.files)) {
      for (const f of a.files) {
        if (f?.url) f.url = await ensure(f.url);
      }
    }
  }

  return snapshot;
}

module.exports = { copyReferencedAssets };
