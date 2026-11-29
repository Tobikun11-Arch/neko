import fs from 'fs';
import os from 'os';
import path from 'path';
import {randomUUID} from 'crypto';
import {v2 as cloudinary, UploadApiResponse} from 'cloudinary';
import {env} from '../config/env';
import {logger} from '../logging/logger';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

/**
 * Where uploaded files live.
 * - Cloudinary when CLOUDINARY_* is set (cloud storage integration):
 *     animal photos → public images in `neko/animals`
 *     guardian documents → `authenticated` (private) assets in `neko/documents`,
 *     only fetched by the backend with a signed URL, never linked publicly.
 * - Local disk under backend/uploads otherwise (development fallback).
 *
 * A stored reference is a string:
 *   "cld:<resourceType>:<publicId>"  for Cloudinary
 *   "<filename>"                     for local disk
 */

const cloudEnabled = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

if (cloudEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

// Serverless hosts (Vercel) have a read-only filesystem except /tmp, so the
// local fallback goes there. Files in /tmp are not persistent: set CLOUDINARY_*
// in production.
const LOCAL_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), 'uploads')
  : path.resolve(process.cwd(), 'uploads');
export const LOCAL_PHOTO_DIR = path.join(LOCAL_ROOT, 'animals');
const LOCAL_DOC_DIR = path.join(LOCAL_ROOT, 'documents');
for (const dir of [LOCAL_PHOTO_DIR, LOCAL_DOC_DIR]) {
  try {
    fs.mkdirSync(dir, {recursive: true});
  } catch (err) {
    // never crash the whole server at startup over the local upload fallback
    console.error(`[storage] Could not create ${dir}`, err);
  }
}

const EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf'
};

type Incoming = {buffer: Buffer; mimetype: string; originalname: string};

function uploadToCloud(
  file: Incoming,
  opts: {folder: string; type: 'upload' | 'authenticated'}
): Promise<UploadApiResponse> {
  // PDFs go up as "raw" so they are never blocked by Cloudinary's PDF delivery setting
  const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: opts.folder,
        type: opts.type,
        resource_type: resourceType,
        public_id: `${randomUUID()}${resourceType === 'raw' ? '.pdf' : ''}`,
        overwrite: false
      },
      (err, result) => (err || !result ? reject(err) : resolve(result))
    );
    stream.end(file.buffer);
  });
}

function fail(err: unknown): never {
  logger.error({err}, 'File upload failed');
  throw new ApiError(502, ErrorCodes.INTERNAL_ERROR, 'Could not store the file. Please try again.');
}

export const storageService = {
  cloudEnabled,

  /** Public photo (animals, fundraisers, profile photos). Returns the URL to save. */
  async savePhoto(file: Incoming, folder: 'animals' | 'avatars' = 'animals'): Promise<string> {
    if (cloudEnabled) {
      try {
        const res = await uploadToCloud(file, {folder: `neko/${folder}`, type: 'upload'});
        return res.secure_url;
      } catch (err) {
        fail(err);
      }
    }
    // local fallback keeps every public photo in one served folder
    const name = `${randomUUID()}${EXT[file.mimetype] ?? ''}`;
    await fs.promises.writeFile(path.join(LOCAL_PHOTO_DIR, name), file.buffer);
    return `/uploads/animals/${name}`;
  },

  /** Private guardian document. Returns a storage reference (never a public URL). */
  async saveDocument(file: Incoming): Promise<string> {
    if (cloudEnabled) {
      try {
        const res = await uploadToCloud(file, {folder: 'neko/documents', type: 'authenticated'});
        return `cld:${res.resource_type}:${res.public_id}`;
      } catch (err) {
        fail(err);
      }
    }
    const name = `${randomUUID()}${EXT[file.mimetype] ?? ''}`;
    await fs.promises.writeFile(path.join(LOCAL_DOC_DIR, name), file.buffer);
    return name;
  },

  /** Bytes of a private document, for the authenticated download routes */
  async readDocument(ref: string, mimeType: string): Promise<Buffer> {
    if (ref.startsWith('cld:')) {
      const [, resourceType, ...rest] = ref.split(':');
      const publicId = rest.join(':');
      const url = cloudinary.url(publicId, {
        resource_type: resourceType,
        type: 'authenticated',
        sign_url: true,
        secure: true,
        ...(resourceType === 'image' ? {format: (EXT[mimeType] ?? '.jpg').slice(1)} : {})
      });
      const res = await fetch(url);
      if (!res.ok) {
        logger.error({status: res.status}, 'Could not fetch private document from Cloudinary');
        throw new ApiError(502, ErrorCodes.INTERNAL_ERROR, 'Could not load the document');
      }
      return Buffer.from(await res.arrayBuffer());
    }
    try {
      return await fs.promises.readFile(path.join(LOCAL_DOC_DIR, path.basename(ref)));
    } catch {
      throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Document not found');
    }
  },

  /** Best-effort delete of a replaced photo or document */
  remove(refOrUrl: string | null | undefined) {
    if (!refOrUrl) return;
    if (refOrUrl.startsWith('cld:')) {
      const [, resourceType, ...rest] = refOrUrl.split(':');
      cloudinary.uploader
        .destroy(rest.join(':'), {resource_type: resourceType, type: 'authenticated'})
        .catch(err => logger.warn({err}, 'Could not delete old document'));
      return;
    }
    const cloudPhoto = refOrUrl.match(/\/image\/upload\/(?:v\d+\/)?(neko\/(?:animals|avatars)\/[^.]+)\./);
    if (cloudPhoto) {
      cloudinary.uploader
        .destroy(cloudPhoto[1], {resource_type: 'image'})
        .catch(err => logger.warn({err}, 'Could not delete old photo'));
      return;
    }
    const local = refOrUrl.startsWith('/uploads/animals/')
      ? path.join(LOCAL_PHOTO_DIR, path.basename(refOrUrl))
      : path.join(LOCAL_DOC_DIR, path.basename(refOrUrl));
    fs.rm(local, {force: true}, () => undefined);
  }
};
