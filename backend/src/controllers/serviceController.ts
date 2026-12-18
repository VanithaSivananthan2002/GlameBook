import { NextFunction, Request, Response } from 'express';
import { Artist } from '../models/Artist';
import { Service } from '../models/Service';
import { ApiError } from '../utils/apiError';

export async function listServices(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { category, search, activeOnly } = req.query;
    const filter: Record<string, unknown> = {};

    if (activeOnly !== 'false') {
      filter.isActive = true;
    }
    if (category && typeof category === 'string') {
      filter.category = category;
    }
    if (search && typeof search === 'string') {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    const services = await Service.find(filter).sort({ category: 1, name: 1 });
    res.json({ success: true, data: services });
  } catch (err) {
    next(err);
  }
}

export async function getServiceById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      throw new ApiError(404, 'Beauty service not found.');
    }

    const availableArtists = await Artist.find({
      approvalStatus: 'approved',
      'servicesOffered.serviceId': service._id,
    })
      .populate('userId', 'name profileImage city')
      .sort({ ratingAverage: -1 });

    res.json({
      success: true,
      data: {
        service,
        availableArtists,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const service = await Service.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Beauty service created successfully.',
      data: service,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!service) {
      throw new ApiError(404, 'Beauty service not found.');
    }
    res.json({
      success: true,
      message: 'Beauty service updated successfully.',
      data: service,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      throw new ApiError(404, 'Beauty service not found.');
    }
    res.json({
      success: true,
      message: 'Beauty service deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}
