import { NextFunction, Response } from 'express';
import { Types } from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth';
import { Artist } from '../models/Artist';
import { BridalPackage } from '../models/BridalPackage';
import { Service } from '../models/Service';
import { BookingStatus, ServiceBooking } from '../models/ServiceBooking';
import {
  findMatchingAvailableArtists,
  isArtistAvailableForSlot,
} from '../services/availabilityService';
import { notifyAdmins, sendNotification } from '../services/notificationService';
import { ApiError } from '../utils/apiError';
import { generateCode } from '../utils/codeGenerator';
import { addMinutesToTime, isTodayOrFuture } from '../utils/dateTime';

export async function createBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      serviceId,
      artistId,
      additionalServiceIds,
      bridalPackageId,
      bookingDate,
      startTime,
      locationType,
      serviceAddress,
      customerName,
      customerPhone,
      notes,
    } = req.body;

    if (!isTodayOrFuture(bookingDate)) {
      throw new ApiError(400, 'Booking date must be today or a future date.');
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      throw new ApiError(404, 'Selected beauty service is not available.');
    }

    if (!service.locationOptions.includes(locationType)) {
      throw new ApiError(400, `This service does not support ${locationType} appointments.`);
    }

    let totalDuration = service.durationMinutes;
    let totalAmount = service.basePrice;

    if (Array.isArray(additionalServiceIds) && additionalServiceIds.length > 0) {
      const addOns = await Service.find({
        _id: { $in: additionalServiceIds },
        isActive: true,
      });
      for (const addOn of addOns) {
        totalDuration += addOn.durationMinutes;
        totalAmount += addOn.basePrice;
      }
    }

    if (bridalPackageId) {
      const pkg = await BridalPackage.findById(bridalPackageId);
      if (!pkg || !pkg.isActive) {
        throw new ApiError(404, 'Selected bridal package is not available.');
      }
      totalAmount = Math.max(0, pkg.basePrice - pkg.discountAmount);
      if (Array.isArray(additionalServiceIds) && additionalServiceIds.length > 0) {
        const addOns = await Service.find({ _id: { $in: additionalServiceIds }, isActive: true });
        for (const addOn of addOns) {
          totalAmount += addOn.basePrice;
        }
      }
    }

    const endTime = addMinutesToTime(startTime, Math.min(totalDuration, 600));

    // Check matching available artists
    const matchingArtists = await findMatchingAvailableArtists({
      serviceId,
      bookingDate,
      startTime,
      endTime,
      locationType,
      specificArtistId: artistId,
    });

    if (matchingArtists.length === 0) {
      throw new ApiError(
        409,
        artistId
          ? 'The selected artist is unavailable for this date, time, or service location.'
          : 'No matching beauty artists are available for the selected date and time.'
      );
    }

    // If a specific artist was chosen and has a custom price for the primary service, adjust base service price
    if (artistId && !bridalPackageId) {
      const chosenArtist = matchingArtists[0];
      const offered = chosenArtist.servicesOffered.find(
        (s) => s.serviceId.toString() === serviceId
      );
      if (offered) {
        totalAmount = totalAmount - service.basePrice + offered.customPrice;
      }
    }

    const advanceAmount = Math.round(totalAmount * 0.3);
    const bookingCode = generateCode('BK');

    const booking = await ServiceBooking.create({
      bookingCode,
      customerId: req.user!.userId,
      artistId: artistId ? new Types.ObjectId(artistId) : undefined,
      targetArtistIds: matchingArtists.map((a) => a._id),
      serviceId: service._id,
      additionalServiceIds: additionalServiceIds || [],
      bridalPackageId: bridalPackageId || undefined,
      bookingDate,
      startTime,
      endTime,
      locationType,
      serviceAddress,
      customerName,
      customerPhone,
      notes: notes || '',
      status: 'Pending',
      totalAmount,
      advanceAmount,
      paidAmount: 0,
      paymentStatus: 'unpaid',
      statusHistory: [
        {
          status: 'Pending',
          changedAt: new Date(),
          changedBy: new Types.ObjectId(req.user!.userId),
          note: 'Booking request submitted by customer.',
        },
      ],
    });

    // Notify customer
    await sendNotification({
      recipientId: req.user!.userId,
      recipientRole: 'customer',
      title: 'Booking Request Submitted',
      body: `Your booking request ${booking.bookingCode} for ${service.name} on ${bookingDate} at ${startTime} has been sent to matching available artists.`,
      type: 'booking_submitted',
      referenceType: 'booking',
      referenceId: booking._id,
    });

    // Notify only matching available artists
    await Promise.all(
      matchingArtists.map((artist) => {
        const artistUser = artist.userId as unknown as { _id?: Types.ObjectId } | Types.ObjectId;
        const recipientUserId =
          typeof artistUser === 'object' && artistUser !== null && '_id' in artistUser && artistUser._id
            ? artistUser._id
            : artist.userId;

        return sendNotification({
          recipientId: recipientUserId,
          recipientRole: 'artist',
          title: 'New Matching Booking Request',
          body: `${service.name} requested on ${bookingDate} (${startTime} - ${endTime}) by ${customerName}.`,
          type: 'new_booking_request',
          referenceType: 'booking',
          referenceId: booking._id,
        });
      })
    );

    // Notify admin
    await notifyAdmins({
      title: 'New Service Booking Request',
      body: `Booking ${booking.bookingCode} submitted for ${service.name} on ${bookingDate}.`,
      type: 'admin_new_booking',
      referenceType: 'booking',
      referenceId: booking._id,
    });

    const populated = await ServiceBooking.findById(booking._id)
      .populate('serviceId', 'name category basePrice durationMinutes imageUrl')
      .populate('artistId', 'displayName city ratingAverage');

    res.status(201).json({
      success: true,
      message: 'Booking request submitted successfully.',
      data: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.query;
    const filter: Record<string, unknown> = {};

    if (req.user!.role === 'customer') {
      filter.customerId = req.user!.userId;
    } else if (req.user!.role === 'artist') {
      const artist = await Artist.findOne({ userId: req.user!.userId });
      if (!artist) {
        res.json({ success: true, data: [] });
        return;
      }
      filter.$or = [
        { artistId: artist._id },
        {
          status: 'Pending',
          targetArtistIds: artist._id,
          rejectedByArtistIds: { $ne: artist._id },
        },
      ];
    }

    if (status && typeof status === 'string') {
      filter.status = status;
    }

    const bookings = await ServiceBooking.find(filter)
      .populate('serviceId', 'name category basePrice durationMinutes imageUrl')
      .populate('additionalServiceIds', 'name category basePrice durationMinutes')
      .populate('bridalPackageId', 'name tierNumber basePrice')
      .populate({
        path: 'artistId',
        select: 'displayName city studioAddress ratingAverage userId',
        populate: { path: 'userId', select: 'name phone profileImage' },
      })
      .populate('customerId', 'name email phone profileImage')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await ServiceBooking.findById(req.params.id)
      .populate('serviceId', 'name category basePrice durationMinutes imageUrl')
      .populate('additionalServiceIds', 'name category basePrice durationMinutes')
      .populate('bridalPackageId', 'name tierNumber basePrice')
      .populate({
        path: 'artistId',
        select: 'displayName city studioAddress ratingAverage userId',
        populate: { path: 'userId', select: 'name phone profileImage' },
      })
      .populate('customerId', 'name email phone profileImage');

    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (req.user!.role === 'customer' && booking.customerId._id.toString() !== req.user!.userId) {
      throw new ApiError(403, 'You are not authorized to view this booking.');
    }

    if (req.user!.role === 'artist') {
      const artist = await Artist.findOne({ userId: req.user!.userId });
      const isAssigned = artist && booking.artistId && booking.artistId._id.toString() === artist._id.toString();
      const isTargeted =
        artist && booking.targetArtistIds.some((id) => id.toString() === artist._id.toString());
      if (!isAssigned && !isTargeted) {
        throw new ApiError(403, 'You are not authorized to view this booking.');
      }
    }

    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
}

export async function respondToBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { action, reason } = req.body as { action: 'accept' | 'reject'; reason?: string };
    if (action !== 'accept' && action !== 'reject') {
      throw new ApiError(400, "Action must be either 'accept' or 'reject'.");
    }

    const artist = await Artist.findOne({ userId: req.user!.userId });
    if (!artist) {
      throw new ApiError(404, 'Artist profile not found.');
    }
    if (artist.approvalStatus !== 'approved') {
      throw new ApiError(403, 'Your artist account must be approved before responding to bookings.');
    }

    const booking = await ServiceBooking.findById(req.params.id).populate('serviceId', 'name');
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (booking.status !== 'Pending') {
      throw new ApiError(409, `Booking is already ${booking.status}.`);
    }

    const isEligible =
      (booking.artistId && booking.artistId.toString() === artist._id.toString()) ||
      booking.targetArtistIds.some((id) => id.toString() === artist._id.toString());

    if (!isEligible) {
      throw new ApiError(403, 'You are not eligible to respond to this booking request.');
    }

    if (action === 'accept') {
      // Prevent double booking at acceptance time
      const availability = await isArtistAvailableForSlot(artist, {
        serviceId: booking.serviceId._id.toString(),
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        locationType: booking.locationType,
      });

      if (!availability.available) {
        throw new ApiError(409, availability.reason || 'You already have a conflicting booking.');
      }

      const nextStatus: BookingStatus = booking.paidAmount > 0 ? 'Confirmed' : 'Accepted';
      booking.artistId = artist._id;
      booking.status = nextStatus;
      booking.statusHistory.push({
        status: nextStatus,
        changedAt: new Date(),
        changedBy: new Types.ObjectId(req.user!.userId),
        note: `Accepted by ${artist.displayName}`,
      });
      await booking.save();

      await sendNotification({
        recipientId: booking.customerId,
        recipientRole: 'customer',
        title: 'Booking Accepted!',
        body: `${artist.displayName} accepted your booking ${booking.bookingCode} on ${booking.bookingDate} at ${booking.startTime}.`,
        type: 'booking_accepted',
        referenceType: 'booking',
        referenceId: booking._id,
      });

      res.json({
        success: true,
        message: 'Booking request accepted.',
        data: booking,
      });
      return;
    }

    // Reject path
    if (!booking.rejectedByArtistIds.some((id) => id.toString() === artist._id.toString())) {
      booking.rejectedByArtistIds.push(artist._id);
    }

    const allTargetsRejected =
      (booking.artistId && booking.artistId.toString() === artist._id.toString()) ||
      booking.targetArtistIds.every((tId) =>
        booking.rejectedByArtistIds.some((rId) => rId.toString() === tId.toString())
      );

    if (allTargetsRejected) {
      booking.status = 'Rejected';
      booking.statusHistory.push({
        status: 'Rejected',
        changedAt: new Date(),
        changedBy: new Types.ObjectId(req.user!.userId),
        note: reason || 'Declined by artist.',
      });

      await sendNotification({
        recipientId: booking.customerId,
        recipientRole: 'customer',
        title: 'Booking Request Declined',
        body: `Your booking ${booking.bookingCode} could not be fulfilled (${reason || 'artist unavailable'}). Please try another time or artist.`,
        type: 'booking_rejected',
        referenceType: 'booking',
        referenceId: booking._id,
      });
    }

    await booking.save();
    res.json({
      success: true,
      message: 'Booking request declined.',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status, note } = req.body as { status: BookingStatus; note?: string };
    const allowed: BookingStatus[] = ['Confirmed', 'In Progress', 'Completed'];
    if (!allowed.includes(status)) {
      throw new ApiError(400, `Invalid status transition. Allowed: ${allowed.join(', ')}`);
    }

    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (req.user!.role === 'artist') {
      const artist = await Artist.findOne({ userId: req.user!.userId });
      if (!artist || !booking.artistId || booking.artistId.toString() !== artist._id.toString()) {
        throw new ApiError(403, 'Only the assigned artist can update this booking status.');
      }
    }

    const previousStatus = booking.status;
    booking.status = status;
    booking.statusHistory.push({
      status,
      changedAt: new Date(),
      changedBy: new Types.ObjectId(req.user!.userId),
      note: note || `Status updated to ${status}`,
    });
    await booking.save();

    if (status === 'Completed' && previousStatus !== 'Completed' && booking.artistId) {
      await Artist.findByIdAndUpdate(booking.artistId, {
        $inc: {
          totalCompletedBookings: 1,
          totalEarnings: booking.totalAmount,
        },
      });
    }

    await sendNotification({
      recipientId: booking.customerId,
      recipientRole: 'customer',
      title: `Booking ${status}`,
      body: `Your booking ${booking.bookingCode} is now ${status}.`,
      type: `booking_${status.toLowerCase().replace(/\s+/g, '_')}`,
      referenceType: 'booking',
      referenceId: booking._id,
    });

    res.json({
      success: true,
      message: `Booking marked as ${status}.`,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { reason } = req.body as { reason?: string };
    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }

    if (req.user!.role === 'customer' && booking.customerId.toString() !== req.user!.userId) {
      throw new ApiError(403, 'You can only cancel your own bookings.');
    }

    if (req.user!.role === 'artist') {
      const artist = await Artist.findOne({ userId: req.user!.userId });
      if (!artist || !booking.artistId || booking.artistId.toString() !== artist._id.toString()) {
        throw new ApiError(403, 'You can only cancel your assigned bookings.');
      }
    }

    if (booking.status === 'Completed' || booking.status === 'Cancelled') {
      throw new ApiError(400, `Cannot cancel a booking that is already ${booking.status}.`);
    }

    // Check cancellation window notice (24h rule)
    const appointmentDateTime = new Date(`${booking.bookingDate}T${booking.startTime}:00Z`);
    const hoursUntil = (appointmentDateTime.getTime() - Date.now()) / (1000 * 60 * 60);
    const lateCancelNote =
      hoursUntil < 24 && req.user!.role === 'customer'
        ? 'Cancelled within 24 hours of appointment (advance may be non-refundable per policy).'
        : '';

    booking.status = 'Cancelled';
    booking.cancellationReason = reason || lateCancelNote || 'Cancelled by user';
    booking.cancelledBy = new Types.ObjectId(req.user!.userId);
    booking.cancelledAt = new Date();
    booking.statusHistory.push({
      status: 'Cancelled',
      changedAt: new Date(),
      changedBy: new Types.ObjectId(req.user!.userId),
      note: booking.cancellationReason,
    });
    await booking.save();

    if (booking.artistId && req.user!.role !== 'artist') {
      const artist = await Artist.findById(booking.artistId).select('userId');
      if (artist) {
        await sendNotification({
          recipientId: artist.userId,
          recipientRole: 'artist',
          title: 'Booking Cancelled',
          body: `Booking ${booking.bookingCode} on ${booking.bookingDate} was cancelled.`,
          type: 'booking_cancelled',
          referenceType: 'booking',
          referenceId: booking._id,
        });
      }
    }

    if (req.user!.role !== 'customer') {
      await sendNotification({
        recipientId: booking.customerId,
        recipientRole: 'customer',
        title: 'Booking Cancelled',
        body: `Booking ${booking.bookingCode} was cancelled: ${booking.cancellationReason}`,
        type: 'booking_cancelled',
        referenceType: 'booking',
        referenceId: booking._id,
      });
    }

    res.json({
      success: true,
      message: 'Booking cancelled successfully.',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}
