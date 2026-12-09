import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { MAX_IMAGE_BYTES } from '@moneta/shared';
import { z } from 'zod';

const manifestSchema = z.array(
  z.object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    description: z.string(),
    category: z.string(),
    expectedAssetIds: z.array(z.string()),
    localFile: z.string().optional(),
    fileUrl: z.url().optional(),
    author: z.string().trim().min(1).optional(),
    resolvedLicense: z.string().trim().optional(),
  }),
);
const reviewSchema = z.record(
  z.string(),
  z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/), scene: z.string().trim().min(1) }),
);
const reusableLicense = /^(?:public domain|cc0(?: 1\.0)?|cc by(?:-sa)? [1-4]\.\d(?: [a-z]+)?)$/i;
type Entry = z.infer<typeof manifestSchema>[number];
type Photo = Entry & { bytes: Buffer; sha256: string; width: number; height: number };

export async function loadDataset(manifest: string, photosDir: string, reviewFile?: string) {
  const manifestBytes = await readFile(manifest);
  const entries = manifestSchema.parse(JSON.parse(manifestBytes.toString('utf8')));
  const review = reviewFile ? reviewSchema.parse(JSON.parse(await readFile(reviewFile, 'utf8'))) : undefined;
  if (new Set(entries.map(({ id }) => id)).size !== entries.length) throw new Error('Duplicate photo id.');
  const root = await realpath(photosDir);
  const photos: Photo[] = [];
  const inventory = [];
  const exclusions = [];
  for (const entry of entries) {
    const inspected = await inspect(entry, root);
    if (typeof inspected === 'string') {
      exclusions.push({ id: entry.id, reason: inspected });
      continue;
    }
    const { bytes, ...publicPhoto } = inspected;
    inventory.push({ ...publicPhoto, size: bytes.length });
    if (review?.[entry.id]?.sha256 === inspected.sha256) photos.push(inspected);
    else if (review)
      exclusions.push({
        id: entry.id,
        reason: review[entry.id] ? 'review hash differs' : 'scene not approved in review',
      });
  }
  return { manifestSha256: sha256(manifestBytes), entries: entries.length, photos, inventory, exclusions };
}

async function inspect(entry: Entry, root: string): Promise<Photo | string> {
  if (!entry.localFile || !entry.fileUrl) return 'unresolved source or file';
  const source = new URL(entry.fileUrl);
  if (
    source.protocol !== 'https:' ||
    source.hostname !== 'upload.wikimedia.org' ||
    !entry.author ||
    !entry.resolvedLicense ||
    !reusableLicense.test(entry.resolvedLicense)
  )
    return 'unverified reusable Wikimedia license';

  const filename = `${entry.id}.jpg`;
  if (path.basename(entry.localFile) !== filename) return 'unexpected filename';
  let bytes: Buffer;
  try {
    const local = await realpath(path.join(root, filename));
    if (path.dirname(local) !== root) return 'file resolves outside the photo directory';
    const info = await stat(local);
    if (!info.isFile()) return 'local file unavailable';
    if (info.size > MAX_IMAGE_BYTES) return 'over 1 MB';
    bytes = await readFile(local);
  } catch {
    return 'local file unavailable';
  }
  if (bytes.length > MAX_IMAGE_BYTES) return 'over 1 MB';
  const size = jpegSize(bytes);
  if (!size) return 'not a supported JPEG';
  if (Math.max(size.width, size.height) > 1024) return 'long side exceeds 1024 pixels';
  return { ...entry, bytes, ...size, sha256: sha256(bytes) };
}

function sha256(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex');
}

function jpegSize(bytes: Buffer) {
  if (bytes.length < 12 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.lastIndexOf(Buffer.from([0xff, 0xd9])) < 0) return;
  for (let offset = 2; offset + 3 < bytes.length;) {
    if (bytes[offset++] !== 0xff) return;
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 1 >= bytes.length) return;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) return;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 8) {
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      if (width && height) return { width, height };
      return;
    }
    offset += length;
  }
}
