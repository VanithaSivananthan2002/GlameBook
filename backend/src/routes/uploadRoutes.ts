import { Router } from 'express';
import { uploadSingleImage } from '../controllers/uploadController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.post('/image', authenticate, upload.single('image'), uploadSingleImage);

export default router;
