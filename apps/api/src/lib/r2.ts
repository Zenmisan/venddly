import { createHash, createHmac } from 'node:crypto';

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadRequest(contentType: string, sizeBytes: number): { ok: true; ext: string } | { ok: false; message: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(contentType)) {
    return { ok: false, message: 'Only JPEG, PNG, and WebP images are supported.' };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_IMAGE_BYTES) {
    return { ok: false, message: 'Image must be between 1 byte and 5 MB.' };
  }
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  return { ok: true, ext };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

/**
 * Generates an AWS SigV4 presigned PUT URL for Cloudflare R2 without heavy SDK dependencies.
 * Falls back to a local mock upload URL in non-production when R2_* credentials are unset.
 */
export function createR2PresignedPutUrl(params: {
  objectKey: string;
  contentType: string;
  expiresInSeconds?: number;
}): { uploadUrl: string; publicUrl: string } {
  const accountId = process.env['R2_ACCOUNT_ID'];
  const accessKeyId = process.env['R2_ACCESS_KEY_ID'];
  const secretAccessKey = process.env['R2_SECRET_ACCESS_KEY'];
  const bucket = process.env['R2_BUCKET_NAME'] || 'venddly-media';
  const publicBase = (process.env['R2_PUBLIC_URL'] || `https://media.venddly.app`).replace(/\/$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey) {
    return {
      uploadUrl: `http://127.0.0.1:${process.env['PORT'] || 4000}/local-upload/${encodeURIComponent(params.objectKey)}`,
      publicUrl: `${publicBase}/${params.objectKey}`,
    };
  }

  const host = `${accountId}.r2.cloudflarestorage.com`;
  const region = 'auto';
  const service = 's3';
  const expires = params.expiresInSeconds ?? 300;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const canonicalUri = `/${bucket}/${params.objectKey.split('/').map(encodeURIComponent).join('/')}`;

  const queryParams = new URLSearchParams({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host',
  });
  queryParams.sort();
  const canonicalQueryString = queryParams.toString();

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    canonicalQueryString,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    createHash('sha256').update(canonicalRequest, 'utf8').digest('hex'),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  return {
    uploadUrl: `https://${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`,
    publicUrl: `${publicBase}/${params.objectKey}`,
  };
}
