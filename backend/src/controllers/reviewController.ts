import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth';
import { Artist } from '../models/Artist';
import { Review } from '../models/Review';
import { Saree } from '../models/Saree';
import { ApiError } from '../utils/apiError';

async function recalculateArtistRating(artistId: Types.ObjectId): Promise<void> {
  const stats = await Review.aggregate([
    { $match: { artistId, adminStatus: 'approved' } },
    {
      $group: {
        _id: '$artistId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Artist.findByIdAndUpdate(artistId, {
      ratingAverage: Math.round(stats[0].avg * 10) / 10,
      reviewCount: stats[0].count,
    });
  }
}

async function recalculateSareeRating(sareeId: Types.ObjectId): Promise<void> {
  const stats = await Review.aggregate([
    { $match: { sareeId, adminStatus: 'approved' } },
    {
      $group: {
        _id: '$sareeId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Saree.findByIdAndUpdate(sareeId, {
      ratingAverage: Math.round(stats[0].avg * 10) / 10,
      reviewCount: stats[0].count,
    });
  }
}

export async function listReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { artistId, sareeId, serviceId } = req.query;
    const filter: Record<string, unknown> = { adminStatus: 'approved' };

    if (artistId && typeof artistId === 'string') filter.artistId = artistId;
    if (sareeId && typeof sareeId === 'string') filter.sareeId = sareeId;
    if (serviceId && typeof serviceId === 'string') filter.serviceId = serviceId;

    const reviews = await Review.find(filter)
      .populate('customerId', 'name profileImage')
      .populate('artistId', 'displayName')
      .populate('sareeId', 'name sareeCode')
      .populate('serviceId', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
}

export async function createReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { artistId, serviceId, sareeId, bookingId, rentalId, rating, comment, isComplaint } =
      req.body;

    if (!artistId && !serviceId && !sareeId) {
      throw new ApiError(400, 'Please specify an artist, service, or saree to review.');
    }

    const review = await Review.create({
      customerId: req.user!.userId,
      artistId: artistId || undefined,
      serviceId: serviceId || undefined,
      sareeId: sareeId || undefined,
      bookingId: bookingId || undefined,
      rentalId: rentalId || undefined,
      rating,
      comment,
      isComplaint: Boolean(isComplaint),
    });

    if (artistId) {
      await recalculateArtistRating(new Types.ObjectId(artistId));
    }
    if (sareeId) {
      await recalculateSareeRating(new Types.ObjectId(sareeId));
    }

    const populated = await Review.findById(review._id).populate(
      'customerId',
      'name profileImage'
    );

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully.',
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function moderateReview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { adminStatus, adminReply } = req.body as {
      adminStatus?: 'approved' | 'flagged' | 'hidden';
      adminReply?: string;
    };

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          ...(adminStatus ? { adminStatus } : {}),
          ...(adminReply !== undefined ? { adminReply } : {}),
        },
      },
      { new: true }
    );

    if (!review) {
      throw new ApiError(404, 'Review not found.');
    }

    if (review.artistId) await recalculateArtistRating(review.artistId);
    if (review.sareeId) await recalculateSareeRating(review.sareeId);

    res.json({
      success: true,
      message: 'Review updated.',
      data: review,
    });
  } catch (err) {
    next(err);
  }
}
