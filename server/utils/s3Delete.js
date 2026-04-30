const path = require('path');
const fs = require('fs');

let s3Client = null;
let DeleteObjectCommand = null;

if (process.env.S3_BUCKET) {
  const { S3Client, DeleteObjectCommand: DOC } = require('@aws-sdk/client-s3');
  s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-southeast-2' });
  DeleteObjectCommand = DOC;
}

function extractS3Key(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.startsWith('/') ? parsed.pathname.slice(1) : parsed.pathname;
  } catch {
    return null;
  }
}

async function deleteFileFromStorage(fileUrl) {
  if (!fileUrl) return;

  if (fileUrl.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, '..', fileUrl);
    try {
      await fs.promises.unlink(filePath);
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('Local file delete failed:', err.message);
    }
    return;
  }

  if (s3Client && DeleteObjectCommand) {
    const key = extractS3Key(fileUrl);
    if (!key) return;
    try {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
      }));
    } catch (err) {
      console.error('S3 delete failed:', err.message);
    }
  }
}

async function deleteMultipleFromStorage(urls) {
  await Promise.allSettled(urls.map(deleteFileFromStorage));
}

module.exports = { deleteFileFromStorage, deleteMultipleFromStorage };
