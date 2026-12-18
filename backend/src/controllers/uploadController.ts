import { NextFunction, Request, Response } from 'express';
import { uploadImageBuffer } from '../config/cloudinary';
import { ApiError } from '../utils/apiError';

export async function uploadSingleImage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No image file provided.');
    }

    const folder = typeof req.body.folder === 'string' && req.body.folder ? req.body.folder : 'uploads';
    const result = await uploadImageBuffer(req.file.buffer, folder, req.file.mimetype);

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
