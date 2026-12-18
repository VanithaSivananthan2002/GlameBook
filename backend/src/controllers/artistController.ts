import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth';
import { Artist } from '../models/Artist';
import { Review } from '../models/Review';
import { Service } from '../models/Service';
import { ServiceBooking } from '../models/ServiceBooking';
import { findMatchingAvailableArtists } from '../services/availabilityService';
import { ApiError } from '../utils/apiError';
import { addMinutesToTime } from '../utils/dateTime';

export async function listArtists(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { serviceId, city, search, date, startTime, locationType } = req.query;

    // If customer queries availability for a specific slot
    if (
      serviceId &&
      typeof serviceId === 'string' &&
      date &&
      typeof date === 'string' &&
      startTime &&
      typeof startTime === 'string'
    ) {
      const service = await Service.findById(serviceId);
      const duration = service ? service.durationMinutes : 60;
      const endTime = addMinutesToTime(startTime, duration);
      const available = await findMatchingAvailableArtists({
        serviceId,
        bookingDate: date,
        startTime,
        endTime,
        locationType: locationType === 'home_visit' ? 'home_visit' : 'studio',
      });
      res.json({ success: true, data: available });
      return;
    }

    const filter: Record<string, unknown> = { approvalStatus: 'approved' };
    if (serviceId && typeof serviceId === 'string' && Types.ObjectId.isValid(serviceId)) {
      filter['servicesOffered.serviceId'] = new Types.ObjectId(serviceId);
    }
    if (city && typeof city === 'string') {
      filter.city = { $regex: city, $options: 'i' };
    }
    if (search && typeof search === 'string') {
      filter.$or = [
        { displayName: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } },
        { specialties: { $regex: search, $options: 'i' } },
      ];
    }

    const artists = await Artist.find(filter)
      .populate('userId', 'name profileImage city')
      .populate('servicesOffered.serviceId', 'name category basePrice durationMinutes imageUrl')
      .sort({ ratingAverage: -1, totalCompletedBookings: -1 });

    res.json({ success: true, data: artists });
  } catch (err) {
    next(err);
  }
}

export async function getArtistById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const artist = await Artist.findById(req.params.id)
      .populate('userId', 'name profileImage city')
      .populate('servicesOffered.serviceId', 'name category basePrice durationMinutes imageUrl');

    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }

    const reviews = await Review.find({ artistId: artist._id, adminStatus: 'approved' })
      .populate('customerId', 'name profileImage')
      .sort({ createdAt: -1 })
      .limit(25);

    res.json({
      success: true,
      data: {
        artist,
        reviews,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyArtistProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const artist = await Artist.findOne({ userId: req.user!.userId })
      .populate('userId', 'name email phone profileImage city address')
      .populate('servicesOffered.serviceId', 'name category basePrice durationMinutes imageUrl');

    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }

    const [pendingRequestsCount, upcomingCount, completedBookings] = await Promise.all([
      ServiceBooking.countDocuments({
        status: 'Pending',
        $or: [{ artistId: artist._id }, { targetArtistIds: artist._id }],
        rejectedByArtistIds: { $ne: artist._id },
      }),
      ServiceBooking.countDocuments({
        artistId: artist._id,
        status: { $in: ['Accepted', 'Confirmed', 'In Progress'] },
      }),
      ServiceBooking.find({
        artistId: artist._id,
        status: 'Completed',
      })
        .select('bookingCode bookingDate totalAmount customerName serviceId')
        .populate('serviceId', 'name')
        .sort({ updatedAt: -1 })
        .limit(20),
    ]);

    res.json({
      success: true,
      data: {
        artist,
        stats: {
          pendingRequestsCount,
          upcomingCount,
          totalCompletedBookings: artist.totalCompletedBookings,
          totalEarnings: artist.totalEarnings,
          ratingAverage: artist.ratingAverage,
          reviewCount: artist.reviewCount,
        },
        completedBookings,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMyArtistProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const artist = await Artist.findOneAndUpdate(
      { userId: req.user!.userId },
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('servicesOffered.serviceId', 'name category basePrice durationMinutes');

    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }

    res.json({
      success: true,
      message: 'Artist profile updated successfully.',
      data: artist,
    });
  } catch (err) {
    next(err);
  }
}

export async function addPortfolioImage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { url, publicId, caption, category } = req.body;
    if (!url || typeof url !== 'string') {
      throw new ApiError(400, 'Image URL is required.');
    }

    const artist = await Artist.findOneAndUpdate(
      { userId: req.user!.userId },
      {
        $push: {
          portfolioImages: {
            url,
            publicId: publicId || '',
            caption: caption || '',
            category: category || '',
          },
        },
      },
      { new: true }
    );

    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }

    res.status(201).json({
      success: true,
      message: 'Portfolio image added.',
      data: artist.portfolioImages,
    });
  } catch (err) {
    next(err);
  }
}

export async function removePortfolioImage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const imageId = String(req.params.imageId);
    const artist = await Artist.findOneAndUpdate(
      { userId: req.user!.userId },
      {
        $pull: {
          portfolioImages: { _id: new Types.ObjectId(imageId) },
        },
      },
      { new: true }
    );

    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }

    res.json({
      success: true,
      message: 'Portfolio image removed.',
      data: artist.portfolioImages,
    });
  } catch (err) {
    next(err);
  }
}
