const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');

const LOCAL_ROOT = path.join(__dirname, '..', 'uploads', 'techpacks');

let s3Client = null;
let PutObjectCommand = null;
let GetObjectCommand = null;

if (process.env.S3_BUCKET) {
  const sdk = require('@aws-sdk/client-s3');
  s3Client = new sdk.S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
  PutObjectCommand = sdk.PutObjectCommand;
  GetObjectCommand = sdk.GetObjectCommand;
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function techPackKey(styleId, version) {
  return `techpacks/${styleId}/v${version}.pdf`;
}

async function putTechPackPdf(styleId, version, buffer) {
  const storageKey = techPackKey(styleId, version);
  const hash = sha256(buffer);
  const sizeBytes = buffer.length;

  if (s3Client && process.env.S3_BUCKET) {
    try {
      await s3Client.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: storageKey,
        Body: buffer,
        ContentType: 'application/pdf',
        Metadata: { sha256: hash },
      }));
      return { storageKey, sha256: hash, sizeBytes };
    } catch (err) {
      console.error('[techPackStorage] S3 put failed:', err.message);
      throw err;
    }
  }

  const localPath = path.join(LOCAL_ROOT, String(styleId), `v${version}.pdf`);
  await fs.promises.mkdir(path.dirname(localPath), { recursive: true });
  await fs.promises.writeFile(localPath, buffer);
  return { storageKey, sha256: hash, sizeBytes };
}

async function getTechPackPdfStream(storageKey) {
  if (!storageKey) return null;

  if (s3Client && process.env.S3_BUCKET) {
    try {
      const { Body } = await s3Client.send(new GetObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: storageKey,
      }));
      if (Body instanceof Readable) return Body;
      if (Body && typeof Body.transformToByteArray === 'function') {
        const bytes = await Body.transformToByteArray();
        return Readable.from(Buffer.from(bytes));
      }
      return Body;
    } catch (err) {
      if (err?.$metadata?.httpStatusCode === 404 || err?.name === 'NoSuchKey') return null;
      console.error('[techPackStorage] S3 get failed:', err.message);
      return null;
    }
  }

  const match = storageKey.match(/techpacks\/([^/]+)\/v(\d+)\.pdf/);
  if (!match) return null;
  const localPath = path.join(LOCAL_ROOT, match[1], `v${match[2]}.pdf`);
  if (!fs.existsSync(localPath)) return null;
  return fs.createReadStream(localPath);
}

async function getTechPackPdfBuffer(storageKey) {
  const stream = await getTechPackPdfStream(storageKey);
  if (!stream) return null;
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

module.exports = {
  putTechPackPdf,
  getTechPackPdfStream,
  getTechPackPdfBuffer,
  techPackKey,
};
