import fs from 'fs';
import path from 'path';
import {randomUUID} from 'crypto';
import multer from 'multer';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

/**
 * Local file storage. Animal photos are public; guardian documents are private
 * and only served through authenticated routes.
 * TODO(cloud storage): swap the disk storage below for Cloudinary/S3.
 */
export const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');
export const PUBLIC_PHOTO_DIR = path.join(UPLOAD_ROOT, 'animals');
export const PRIVATE_DOC_DIR = path.join(UPLOAD_ROOT, 'documents');

for (const dir of [PUBLIC_PHOTO_DIR, PRIVATE_DOC_DIR]) {
  fs.mkdirSync(dir, {recursive: true});
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf'];
const EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf'
};

function makeUploader(dir: string, allowed: string[]) {
  return multer({
    storage: multer.diskStorage({
      destination: dir,
      // random names: never trust the uploaded file name
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXT[file.mimetype] ?? ''}`)
    }),
    limits: {fileSize: 5 * 1024 * 1024, files: 2},
    fileFilter: (_req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Upload a JPG, PNG, WEBP or PDF file'));
    }
  });
}

export const animalPhotoUpload = makeUploader(PUBLIC_PHOTO_DIR, IMAGE_TYPES).single('photo');

export const guardianDocumentsUpload = makeUploader(PRIVATE_DOC_DIR, DOCUMENT_TYPES).fields([
  {name: 'idDocument', maxCount: 1},
  {name: 'incomeDocument', maxCount: 1}
]);

/** Public URL path for a stored animal photo */
export const photoUrl = (filename: string) => `/uploads/animals/${filename}`;

/** Delete files multer saved for a request that then failed (validation, rules), so no orphans pile up */
export function discardUploads(req: {file?: Express.Multer.File; files?: unknown}) {
  const list: Express.Multer.File[] = [];
  if (req.file) list.push(req.file);
  if (req.files && typeof req.files === 'object') {
    for (const group of Object.values(req.files as Record<string, Express.Multer.File[]>)) list.push(...group);
  }
  for (const f of list) fs.rm(f.path, {force: true}, () => undefined);
}
