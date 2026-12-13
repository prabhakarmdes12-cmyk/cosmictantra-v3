import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export const MAX_VERIFICATION_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_DOC_MIME_TYPES: ReadonlySet<string> = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export function getPrivateStorageRoot(): string {
  const configured = process.env.CT_PRIVATE_STORAGE_DIR;
  if (configured && configured.trim()) {
    return path.resolve(configured.trim());
  }
  return path.resolve(process.cwd(), '.private-storage', 'kyc');
}

function assertSafePathWithinRoot(root: string, candidate: string): string {
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(candidate);
  if (
    resolvedCandidate !== resolvedRoot &&
    !resolvedCandidate.startsWith(resolvedRoot + path.sep)
  ) {
    throw new Error('INVALID_STORAGE_KEY');
  }
  return resolvedCandidate;
}

export function validateDocBuffer(mimeType: string, buf: Buffer): string | null {
  if (!ALLOWED_DOC_MIME_TYPES.has(mimeType)) {
    return 'Unsupported file format. Upload PDF, PNG, JPEG, or WebP.';
  }
  if (buf.byteLength === 0) {
    return 'Uploaded file is empty.';
  }
  if (buf.byteLength > MAX_VERIFICATION_DOC_BYTES) {
    return 'File exceeds the 5 MB limit.';
  }
  // Verify basic magic bytes so arbitrary scripts cannot spoof MIME type cleanly
  if (mimeType === 'application/pdf') {
    if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return 'Invalid PDF file header.';
    }
  } else if (mimeType === 'image/png') {
    if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
      return 'Invalid PNG file header.';
    }
  } else if (mimeType === 'image/jpeg') {
    if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
      return 'Invalid JPEG file header.';
    }
  }
  return null;
}

export function isR2StorageActive(): boolean {
  return (process.env.CT_STORAGE_DRIVER || 'LOCAL_PRIVATE').trim().toUpperCase() === 'R2';
}

interface R2Config {
  accountId: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  prefix: string;
}

function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const bucket = process.env.R2_BUCKET?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const prefix = (process.env.R2_KEY_PREFIX?.trim() || 'private-kyc').replace(/^\/+|\/+$/g, '');
  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('R2_STORAGE_NOT_CONFIGURED');
  }
  return { accountId, bucket, accessKeyId, secretAccessKey, prefix };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function signR2Request(input: {
  method: 'GET' | 'PUT' | 'DELETE';
  storageKey: string;
  payload: Buffer;
  contentType?: string;
}): { url: string; headers: Record<string, string> } {
  const cfg = getR2Config();
  const normalizedKey = input.storageKey.replace(/^\/+/, '');
  const objectKey = cfg.prefix ? `${cfg.prefix}/${normalizedKey}` : normalizedKey;
  const encodedObjectPath = objectKey
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const canonicalUri = `/${encodeURIComponent(cfg.bucket)}/${encodedObjectPath}`;
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;

  const now = new Date();
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const amzDate = iso;
  const dateStamp = iso.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(input.payload).digest('hex');

  const headersToSign: Array<[string, string]> = [
    ['host', host],
    ['x-amz-content-sha256', payloadHash],
    ['x-amz-date', amzDate],
  ];
  if (input.contentType) {
    headersToSign.push(['content-type', input.contentType]);
  }
  headersToSign.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = headersToSign.map(([k, v]) => `${k}:${v}\n`).join('');
  const signedHeaders = headersToSign.map(([k]) => k).join(';');
  const canonicalRequest = [
    input.method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest, 'utf8').digest('hex'),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, 'auto');
  const kService = hmacSha256(kRegion, 's3');
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders: Record<string, string> = {
    Authorization: authorization,
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
  };
  if (input.contentType) {
    outHeaders['Content-Type'] = input.contentType;
  }

  return {
    url: `https://${host}${canonicalUri}`,
    headers: outHeaders,
  };
}

export async function savePrivateVerificationFile(input: {
  consultantId: string;
  originalFileName: string;
  buffer: Buffer;
}): Promise<{ storageKey: string; sha256: string; safeName: string }> {
  const safeConsultant = input.consultantId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const base = path.basename(input.originalFileName || 'document.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = path.extname(base).slice(0, 12) || '.bin';
  const fileName = `${crypto.randomUUID()}${ext}`;
  const storageKey = `${safeConsultant}/${fileName}`;
  const sha256 = crypto.createHash('sha256').update(input.buffer).digest('hex');

  if (isR2StorageActive()) {
    const signed = signR2Request({
      method: 'PUT',
      storageKey,
      payload: input.buffer,
      contentType: 'application/octet-stream',
    });
    const res = await fetch(signed.url, {
      method: 'PUT',
      headers: signed.headers,
      body: new Uint8Array(input.buffer),
    });
    if (!res.ok) {
      throw new Error(`R2_PUT_FAILED_${res.status}`);
    }
    return { storageKey, sha256, safeName: base };
  }

  const root = getPrivateStorageRoot();
  const targetPath = assertSafePathWithinRoot(root, path.join(root, storageKey));

  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, input.buffer);

  return { storageKey, sha256, safeName: base };
}

export async function readPrivateVerificationFile(storageKey: string): Promise<Buffer> {
  if (isR2StorageActive()) {
    const signed = signR2Request({
      method: 'GET',
      storageKey,
      payload: Buffer.alloc(0),
    });
    const res = await fetch(signed.url, {
      method: 'GET',
      headers: signed.headers,
    });
    if (!res.ok) {
      throw new Error(`R2_GET_FAILED_${res.status}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  const root = getPrivateStorageRoot();
  const targetPath = assertSafePathWithinRoot(root, path.join(root, storageKey));
  return fs.readFile(targetPath);
}

export async function deletePrivateVerificationFile(storageKey: string): Promise<void> {
  if (isR2StorageActive()) {
    const signed = signR2Request({
      method: 'DELETE',
      storageKey,
      payload: Buffer.alloc(0),
    });
    await fetch(signed.url, {
      method: 'DELETE',
      headers: signed.headers,
    }).catch(() => {});
    return;
  }

  const root = getPrivateStorageRoot();
  const targetPath = assertSafePathWithinRoot(root, path.join(root, storageKey));
  await fs.unlink(targetPath).catch(() => {});
}
