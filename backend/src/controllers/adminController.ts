import { NextFunction, Request, Response } from 'express';
import { Artist } from '../models/Artist';
import { Payment } from '../models/Payment';
import { Review } from '../models/Review';
import { Saree } from '../models/Saree';
import { SareeRental } from '../models/SareeRental';
import { Service } from '../models/Service';
import { ServiceBooking } from '../models/ServiceBooking';
import { User } from '../models/User';
import { sendNotification } from '../services/notificationService';
import { runScheduledReminders } from '../services/reminderScheduler';
import { ApiError } from '../utils/apiError';

export async function getDashboardStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const todayStr = new Date().toISOString().slice(0, 10);

    const [
      totalCustomers,
      totalArtists,
      pendingArtists,
      totalServices,
      totalSarees,
      totalBookings,
      pendingBookings,
      completedBookings,
      totalRentals,
      activeRentals,
      overdueRentals,
      revenueStats,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Artist.countDocuments({ approvalStatus: 'approved' }),
      Artist.countDocuments({ approvalStatus: 'pending' }),
      Service.countDocuments({ isActive: true }),
      Saree.countDocuments(),
      ServiceBooking.countDocuments(),
      ServiceBooking.countDocuments({ status: 'Pending' }),
      ServiceBooking.countDocuments({ status: 'Completed' }),
      SareeRental.countDocuments(),
      SareeRental.countDocuments({ status: { $in: ['Confirmed', 'Collected'] } }),
      SareeRental.countDocuments({ status: 'Collected', returnDate: { $lt: todayStr } }),
      Payment.aggregate([
        { $match: { status: 'verified' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$amount' },
            serviceIncome: { $sum: '$breakdown.serviceCharges' },
            rentalIncome: { $sum: '$breakdown.sareeRentalCharges' },
            depositsCollected: { $sum: '$breakdown.securityDeposit' },
            totalRefunds: { $sum: '$breakdown.refundAmount' },
          },
        },
      ]),
    ]);

    const finance = revenueStats[0] || {
      totalRevenue: 0,
      serviceIncome: 0,
      rentalIncome: 0,
      depositsCollected: 0,
      totalRefunds: 0,
    };

    res.json({
      success: true,
      data: {
        users: {
          totalCustomers,
          totalArtists,
          pendingArtists,
        },
        catalog: {
          totalServices,
          totalSarees,
        },
        bookings: {
          totalBookings,
          pendingBookings,
          completedBookings,
        },
        rentals: {
          totalRentals,
          activeRentals,
          overdueRentals,
        },
        finance,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { role, search } = req.query;
    const filter: Record<string, unknown> = {};
    if (role && typeof role === 'string') filter.role = role;
    if (search && typeof search === 'string') {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserActive(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'User not found.');
    if (user.role === 'admin') {
      throw new ApiError(400, 'Cannot deactivate admin accounts via this endpoint.');
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'}.`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllArtists(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { approvalStatus } = req.query;
    const filter: Record<string, unknown> = {};
    if (approvalStatus && typeof approvalStatus === 'string') {
      filter.approvalStatus = approvalStatus;
    }

    const artists = await Artist.find(filter)
      .populate('userId', 'name email phone profileImage isActive city')
      .populate('servicesOffered.serviceId', 'name category')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: artists });
  } catch (err) {
    next(err);
  }
}

export async function approveOrRejectArtist(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { approvalStatus, rejectionReason } = req.body as {
      approvalStatus: 'approved' | 'rejected';
      rejectionReason?: string;
    };

    if (approvalStatus !== 'approved' && approvalStatus !== 'rejected') {
      throw new ApiError(400, "approvalStatus must be 'approved' or 'rejected'.");
    }

    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          approvalStatus,
          rejectionReason: approvalStatus === 'rejected' ? rejectionReason || '' : '',
        },
      },
      { new: true }
    );

    if (!artist) {
      throw new ApiError(404, 'Artist not found.');
    }

    await sendNotification({
      recipientId: artist.userId,
      recipientRole: 'artist',
      title:
        approvalStatus === 'approved'
          ? 'Artist Profile Approved!'
          : 'Artist Registration Update',
      body:
        approvalStatus === 'approved'
          ? 'Congratulations! Your GlamBook artist profile is approved and now visible to customers.'
          : `Your artist application was not approved: ${rejectionReason || 'Please contact support.'}`,
      type: `artist_${approvalStatus}`,
      referenceType: 'artist',
      referenceId: artist._id,
    });

    res.json({
      success: true,
      message: `Artist ${approvalStatus}.`,
      data: artist,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllBookings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && typeof status === 'string') filter.status = status;

    const bookings = await ServiceBooking.find(filter)
      .populate('serviceId', 'name category basePrice')
      .populate('customerId', 'name email phone')
      .populate('artistId', 'displayName city')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

export async function listAllRentals(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && typeof status === 'string') filter.status = status;

    const rentals = await SareeRental.find(filter)
      .populate('sareeId', 'sareeCode name category rentalPricePerDay securityDeposit images')
      .populate('customerId', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: rentals });
  } catch (err) {
    next(err);
  }
}

export async function listAllPayments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, paymentMethod } = req.query;
    const filter: Record<string, unknown> = {};
    if (status && typeof status === 'string') filter.status = status;
    if (paymentMethod && typeof paymentMethod === 'string') filter.paymentMethod = paymentMethod;

    const payments = await Payment.find(filter)
      .populate('customerId', 'name email phone')
      .populate('bookingId', 'bookingCode bookingDate status')
      .populate('rentalId', 'rentalCode startDate returnDate status')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}

export async function listAllReviews(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const reviews = await Review.find()
      .populate('customerId', 'name email')
      .populate('artistId', 'displayName')
      .populate('sareeId', 'name sareeCode')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
}

export async function triggerReminders(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await runScheduledReminders();
    res.json({
      success: true,
      message: 'Reminder checks executed.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
