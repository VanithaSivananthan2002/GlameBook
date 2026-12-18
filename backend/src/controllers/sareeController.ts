import { NextFunction, Request, Response } from 'express';
import { Review } from '../models/Review';
import { Saree } from '../models/Saree';
import { checkSareeAvailability } from '../services/availabilityService';
import { ApiError } from '../utils/apiError';
import { generateCode } from '../utils/codeGenerator';
import { calculateDaysInclusive } from '../utils/dateTime';

export async function listSarees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      category,
      colour,
      design,
      search,
      minPrice,
      maxPrice,
      status,
      startDate,
      returnDate,
    } = req.query;

    const filter: Record<string, unknown> = {};
    if (category && typeof category === 'string') {
      filter.category = category;
    }
    if (colour && typeof colour === 'string') {
      filter.colour = { $regex: colour, $options: 'i' };
    }
    if (design && typeof design === 'string') {
      filter.design = { $regex: design, $options: 'i' };
    }
    if (status && typeof status === 'string') {
      filter.status = status;
    } else {
      filter.status = { $ne: 'unavailable' };
    }
    if (minPrice || maxPrice) {
      const priceFilter: Record<string, number> = {};
      if (minPrice) priceFilter.$gte = Number(minPrice);
      if (maxPrice) priceFilter.$lte = Number(maxPrice);
      filter.rentalPricePerDay = priceFilter;
    }
    if (search && typeof search === 'string') {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { colour: { $regex: search, $options: 'i' } },
        { material: { $regex: search, $options: 'i' } },
        { design: { $regex: search, $options: 'i' } },
        { sareeCode: { $regex: search, $options: 'i' } },
      ];
    }

    let sarees = await Saree.find(filter).sort({ createdAt: -1 });

    // Optional date range filter
    if (
      startDate &&
      typeof startDate === 'string' &&
      returnDate &&
      typeof returnDate === 'string'
    ) {
      const availableSarees = [];
      for (const saree of sarees) {
        const check = await checkSareeAvailability(saree._id.toString(), startDate, returnDate);
        if (check.available) {
          availableSarees.push(saree);
        }
      }
      sarees = availableSarees;
    }

    res.json({ success: true, data: sarees });
  } catch (err) {
    next(err);
  }
}

export async function getSareeById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const saree = await Saree.findById(req.params.id);
    if (!saree) {
      throw new ApiError(404, 'Saree not found.');
    }

    const reviews = await Review.find({ sareeId: saree._id, adminStatus: 'approved' })
      .populate('customerId', 'name profileImage')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: {
        saree,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkSareeDates(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, returnDate } = req.query;
    if (!startDate || !returnDate || typeof startDate !== 'string' || typeof returnDate !== 'string') {
      throw new ApiError(400, 'startDate and returnDate query parameters are required.');
    }
    if (startDate > returnDate) {
      throw new ApiError(400, 'Return date must be on or after the start date.');
    }

    const saree = await Saree.findById(req.params.id);
    if (!saree) {
      throw new ApiError(404, 'Saree not found.');
    }

    const availability = await checkSareeAvailability(saree._id.toString(), startDate, returnDate);
    const durationDays = calculateDaysInclusive(startDate, returnDate);
    const rentalTotal = durationDays * saree.rentalPricePerDay;
    const totalPayable = rentalTotal + saree.securityDeposit;

    res.json({
      success: true,
      data: {
        available: availability.available,
        reason: availability.reason,
        durationDays,
        dailyRate: saree.rentalPricePerDay,
        rentalTotal,
        securityDeposit: saree.securityDeposit,
        totalPayable,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createSaree(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = {
      ...req.body,
      sareeCode: req.body.sareeCode || generateCode('SAR'),
    };
    const saree = await Saree.create(payload);
    res.status(201).json({
      success: true,
      message: 'Saree added to inventory.',
      data: saree,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSaree(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const saree = await Saree.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!saree) {
      throw new ApiError(404, 'Saree not found.');
    }
    res.json({
      success: true,
      message: 'Saree updated successfully.',
      data: saree,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSaree(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const saree = await Saree.findByIdAndDelete(req.params.id);
    if (!saree) {
      throw new ApiError(404, 'Saree not found.');
    }
    res.json({
      success: true,
      message: 'Saree removed from inventory.',
    });
  } catch (err) {
    next(err);
  }
}
