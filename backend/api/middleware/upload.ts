import multer from 'multer';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {LOCAL_PHOTO_DIR} from '../services/storage.service';

/**
 * Upload parsing. Files are held in memory and only stored (Cloudinary, or local
 * disk as a fallback) by storageService after the request passes validation,
 * so a rejected request never leaves a file behind.
 */
export const PUBLIC_PHOTO_DIR = LOCAL_PHOTO_DIR;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = [...IMAGE_TYPES, 'application/pdf'];

function makeUploader(allowed: string[]) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {fileSize: 5 * 1024 * 1024, files: 2},
    fileFilter: (_req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      cb(new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Upload a JPG, PNG, WEBP or PDF file'));
    }
  });
}

export const animalPhotoUpload = makeUploader(IMAGE_TYPES).single('photo');

export const guardianDocumentsUpload = makeUploader(DOCUMENT_TYPES).fields([
  {name: 'idDocument', maxCount: 1},
  {name: 'incomeDocument', maxCount: 1}
]);
