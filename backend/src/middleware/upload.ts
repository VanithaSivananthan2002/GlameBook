import multer from 'multer';
import { ApiError } from '../utils/apiError';

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per image
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new ApiError(400, 'Only image files are allowed.') as unknown as Error);
      return;
    }
    cb(null, true);
  },
});
